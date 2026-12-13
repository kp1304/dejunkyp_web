/**
 * Area windows on the canvas, several at once. A link to an area is fetched in
 * the background and only its window is taken: a new area's window joins the
 * ones already open, a link inside a window replaces just that window. The
 * canvas never reloads. The window used last is on top and owns the address
 * bar; Back and Forward work, and anything that goes wrong falls back to a
 * normal page load.
 */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
// Where windows sit on the canvas (desktop); smaller screens show them full screen instead.
const pinnedToCanvas = window.matchMedia('(min-width: 1025px)');
// Same length as the camera's flight (.nw-world.is-flying) and .nv-app.is-shrinking.
const SHRINK_MS = 600;

const pathOf = (url) => url.pathname + url.search;

export function initAreaNavigation(canvas, { startWindow, stopWindow, forgetWindow }) {
    const areas = new Set([...canvas.querySelectorAll('[data-node]')].map((node) => node.dataset.node));
    const homeTitle = document.querySelector('[data-area-window]') ? 'dejunkyp' : document.title;
    let canvasApi = null;
    let pending = null;
    let layer = 10;
    const watchers = new Set();
    const changed = () => watchers.forEach((watcher) => watcher());

    /** Open areas, the one used last at the end. */
    let stack = [];

    const areaOf = (url) => (url.pathname === '/' ? null : url.pathname.split('/')[1]);

    // Switching theme restyles the whole page, so that one stays a normal page load.
    const isSiteUrl = (url) => url.origin === window.location.origin
        && !url.searchParams.has('theme')
        && (url.pathname === '/' || areas.has(areaOf(url)));

    const viewportNote = (area) => canvas.querySelector(`[data-node="${CSS.escape(area)}"]`);
    const windowFor = (area) => document.querySelector(`[data-area-window="${CSS.escape(area)}"]`);
    const top = () => (stack.length > 0 ? windowFor(stack[stack.length - 1]) : null);

    /**
     * `closing` gives the transition its own timing (see night-wires.css):
     * the window stays in sight while it shrinks into its note.
     */
    const animate = (change, { closing = false } = {}) => {
        if (document.startViewTransition && !reduceMotion.matches) {
            const root = document.documentElement;

            root.classList.toggle('is-closing-window', closing);

            // A skipped animation (say, in a background tab) still runs the change.
            const transition = document.startViewTransition(change);
            transition.ready.catch(() => {});
            transition.finished.finally(() => root.classList.remove('is-closing-window'));
        } else {
            change();
        }
    };

    /**
     * Notes of open areas hide (so they can't open twice) and hand their
     * transition name to their window; the page dresses for open windows.
     */
    const refresh = () => {
        const open = new Set(stack);

        canvas.querySelectorAll('[data-node]').forEach((node) => {
            const isOpen = open.has(node.dataset.node);
            const paper = node.querySelector('[data-transition-name]');

            node.classList.remove('is-lifting');
            node.classList.toggle('is-open', isOpen);

            if (paper) {
                paper.style.viewTransitionName = isOpen ? 'none' : paper.dataset.transitionName;
            }
        });

        canvasApi?.redraw();

        const any = open.size > 0;

        document.body.classList.toggle('nv-page', any);
        document.body.classList.toggle('nw-canvas-page', !any);
        canvas.classList.toggle('nw-viewport--behind', any);
        document.title = top()?.dataset.title ?? homeTitle;
        changed();
    };

    /**
     * Bring a window to the top. Using it (a click, a tab into it) also puts
     * its page in the address bar, so relative links and Back follow it.
     */
    const raise = (area, { updateUrl = false } = {}) => {
        const win = windowFor(area);

        // Gone or closing meanwhile (say, two windows closed in a row).
        if (!win || !stack.includes(area)) {
            return;
        }

        if (!win.classList.contains('is-active-window')) {
            stack = [...stack.filter((item) => item !== area), area];
            win.style.zIndex = String(++layer);
            document.querySelectorAll('[data-area-window]').forEach((other) => other.classList.toggle('is-active-window', other === win));
            document.title = win.dataset.title;
            changed();
        }

        if (updateUrl && pathOf(new URL(win.dataset.url, window.location.origin)) !== pathOf(window.location)) {
            history.replaceState(null, '', win.dataset.url);
        }
    };

    const fetchWindow = async (url) => {
        pending?.abort();
        pending = new AbortController();

        const response = await fetch(url, { signal: pending.signal, headers: { Accept: 'text/html' } });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const page = new DOMParser().parseFromString(await response.text(), 'text/html');
        const win = page.querySelector('[data-area-window]');

        if (!win || !page.querySelector('[data-canvas]')) {
            throw new Error('No area window on that page');
        }

        win.dataset.url = pathOf(url) + url.hash;
        win.dataset.title = page.title;

        return win;
    };

    /**
     * On the desktop, the camera flies back to the note of the window closing
     * while the window turns back into that note, both at once: it shrinks,
     * empties and becomes a blank sheet of the note's paper, tilt and shadow,
     * landing right on the note, which then takes its place.
     * Smaller screens (windows off the canvas) shrink it with a view transition.
     */
    const close = (areasToClose, { push = true } = {}) => {
        const closing = areasToClose.map(windowFor).filter((win) => win && !win.dataset.closing);

        if (closing.length === 0) {
            return;
        }

        const landing = canvasApi?.viewOnNode(closing[closing.length - 1].dataset.areaWindow);
        const inSync = Boolean(landing) && pinnedToCanvas.matches && !reduceMotion.matches;
        const sizes = new Map(closing.map((win) => [win, { w: win.offsetWidth, h: win.offsetHeight }]));

        closing.forEach((win) => {
            win.dataset.closing = 'true';
            win.classList.remove('is-maximized');
            stopWindow(win);
            forgetWindow(win.dataset.areaWindow);
        });
        stack = stack.filter((area) => !areasToClose.includes(area));

        const next = top();
        const nextUrl = next ? next.dataset.url : '/';

        // Only a new address makes a new history entry, so Back after closing reopens it.
        if (push && pathOf(new URL(nextUrl, window.location.origin)) !== pathOf(window.location)) {
            history.pushState(null, '', nextUrl);
        }

        const finish = () => {
            closing.forEach((win) => win.remove());
            refresh();

            if (next) {
                next.classList.remove('is-active-window');
                raise(next.dataset.areaWindow);
            }
        };

        if (!inSync) {
            animate(finish, { closing: true });

            return;
        }

        // Its wire lets go of the window straight away; the camera and the window move together.
        canvasApi.redraw();
        canvasApi.setView(landing, true);

        closing.forEach((win) => {
            const noteElement = viewportNote(win.dataset.areaWindow);
            const size = sizes.get(win);

            win.classList.add('is-shrinking');

            if (!noteElement) {
                win.style.transform = `translate(${landing.x}px, ${landing.y}px) scale(${landing.scale})`;

                return;
            }

            const note = { x: noteElement.offsetLeft, y: noteElement.offsetTop, w: noteElement.offsetWidth, h: noteElement.offsetHeight };
            const tilt = getComputedStyle(noteElement).getPropertyValue('--tilt').trim() || '0deg';
            const sx = note.w / size.w;
            const sy = note.h / size.h;

            // Turn around the note's middle, then squash the window to the note's size.
            win.style.transform = `translate(${landing.x}px, ${landing.y}px) scale(${landing.scale}) `
                + `translate(${note.x + note.w / 2}px, ${note.y + note.h / 2}px) rotate(${tilt}) `
                + `translate(${-note.w / 2}px, ${-note.h / 2}px) scale(${sx}, ${sy})`;

            // The note's 2px edge and 6/7px shadow, undoing the squash so they land at their real size.
            win.style.borderWidth = `${2 / sy}px ${2 / sx}px`;
            win.style.boxShadow = `${6 / sx}px ${7 / sy}px 0 #000`;
        });

        setTimeout(finish, SHRINK_MS);
    };

    const open = async (href, { push = true } = {}) => {
        const url = new URL(href, window.location.href);
        const area = areaOf(url);

        if (area === null) {
            close([...stack], { push });

            return;
        }

        let fresh;

        try {
            fresh = await fetchWindow(url);
        } catch (error) {
            if (error.name !== 'AbortError') {
                window.location.assign(url);
            }

            return;
        }

        if (push) {
            history.pushState(null, '', url);
        }

        animate(() => {
            const old = windowFor(area);
            const win = document.adoptNode(fresh);

            if (old) {
                stopWindow(old);
                old.replaceWith(win);
            } else {
                document.body.append(win);
            }

            stack = [...stack.filter((item) => item !== area), area];
            refresh();
            startWindow(win);
            canvasApi?.redraw();
            raise(area);
            window.scrollTo(0, 0);

            if (!win.contains(document.activeElement)) {
                win.setAttribute('tabindex', '-1');
                win.focus({ preventScroll: true });
            }
        });
    };

    const listen = () => {
        document.addEventListener('click', (event) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                return;
            }

            const link = event.target.closest('a[href]');

            if (!link || link.target || link.hasAttribute('download')) {
                return;
            }

            const win = link.closest('[data-area-window]');

            if (win && link.hasAttribute('data-window-close')) {
                event.preventDefault();
                close([win.dataset.areaWindow]);

                return;
            }

            // Jumps within a page (#skill-tree, a heading) stay ordinary links.
            if (link.getAttribute('href').startsWith('#')) {
                return;
            }

            const url = new URL(link.href);
            const here = win ? new URL(win.dataset.url, window.location.origin) : window.location;

            if (!isSiteUrl(url) || pathOf(url) === pathOf(here)) {
                return;
            }

            event.preventDefault();
            open(url.href);
        });

        // Using a window brings it to the top and puts its page in the address bar.
        const use = (event) => {
            const win = event.target.closest?.('[data-area-window]');

            if (win) {
                raise(win.dataset.areaWindow, { updateUrl: true });
            }
        };

        document.addEventListener('pointerdown', use, true);
        document.addEventListener('focusin', use);

        window.addEventListener('popstate', () => {
            const area = areaOf(window.location);

            if (area === null) {
                close([...stack], { push: false });

                return;
            }

            const win = windowFor(area);

            if (win && pathOf(new URL(win.dataset.url, window.location.origin)) === pathOf(window.location)) {
                raise(area);

                return;
            }

            open(window.location.href, { push: false });
        });
    };

    // The canvas is started after navigation (it needs `open`), then handed back here.
    const attach = (api) => {
        canvasApi = api;
    };

    // A window that came with the page (an area link opened directly).
    document.querySelectorAll('[data-area-window]').forEach((win) => {
        win.dataset.url = pathOf(window.location) + window.location.hash;
        win.dataset.title = document.title;
        stack.push(win.dataset.areaWindow);
    });

    if (stack.length > 0) {
        raise(stack[stack.length - 1]);
    }

    refresh();

    return {
        open,
        listen,
        attach,
        raise: (area) => raise(area, { updateUrl: true }),
        // Open areas, the one in use last; and the page each one shows.
        openAreas: () => [...stack],
        pageOf: (area) => windowFor(area)?.dataset.url ?? null,
        // Called whenever windows open, close or change order.
        watch: (watcher) => watchers.add(watcher),
    };
}
