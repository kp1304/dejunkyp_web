/**
 * Opens areas without leaving the canvas. A link to the home page or to an
 * area is fetched in the background; everything on the page except the
 * canvas is swapped for the new page's, so the canvas keeps its place and
 * never reloads. The address bar, Back and Forward work as usual, and
 * anything that goes wrong falls back to a normal page load.
 */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const pageKey = (url) => url.pathname + url.search;

export function initAreaNavigation(canvas, { beforeSwap, afterSwap }) {
    let canvasApi = null;
    const areas = new Set([...canvas.querySelectorAll('[data-node]')].map((node) => node.dataset.node));
    let shown = pageKey(window.location);
    let pending = null;

    // Switching theme restyles the whole page, so that one stays a normal page load.
    const isAreaUrl = (url) => url.origin === window.location.origin
        && !url.searchParams.has('theme')
        && (url.pathname === '/' || areas.has(url.pathname.split('/')[1]));

    // The open area's note hides (its window is open, so it can't be opened twice)
    // and hands its transition name to the window, so the note grows into it.
    const nameNotes = () => {
        const open = document.querySelector('[data-area-window]')?.dataset.areaWindow;

        canvas.querySelectorAll('[data-node]').forEach((node) => {
            node.classList.remove('is-lifting');
            node.classList.toggle('is-open', node.dataset.node === open);

            const paper = node.querySelector('[data-transition-name]');

            if (paper) {
                paper.style.viewTransitionName = node.dataset.node === open ? 'none' : paper.dataset.transitionName;
            }
        });
    };

    const swapIn = (page) => {
        const theirCanvas = page.querySelector('[data-canvas]');

        beforeSwap();

        [...document.body.children].forEach((element) => {
            if (element !== canvas) {
                element.remove();
            }
        });

        // Same order as the new page, without ever moving the canvas itself.
        let beforeCanvas = true;

        [...page.body.childNodes].forEach((child) => {
            if (child === theirCanvas) {
                beforeCanvas = false;
            } else if (beforeCanvas) {
                canvas.before(document.adoptNode(child));
            } else {
                document.body.append(document.adoptNode(child));
            }
        });

        canvas.className = theirCanvas.className;

        if (theirCanvas.hasAttribute('role')) {
            canvas.setAttribute('role', theirCanvas.getAttribute('role'));
        } else {
            canvas.removeAttribute('role');
        }

        document.body.className = page.body.className;
        document.title = page.title;
        nameNotes();
        window.scrollTo(0, 0);
        afterSwap();
        canvasApi?.hideOpenWires();

        const win = document.querySelector('[data-area-window]');

        if (win && !win.contains(document.activeElement)) {
            win.setAttribute('tabindex', '-1');
            win.focus({ preventScroll: true });
        }
    };

    const open = async (href, { push = true } = {}) => {
        const url = new URL(href, window.location.href);

        pending?.abort();
        pending = new AbortController();

        let page;

        try {
            const response = await fetch(url, { signal: pending.signal, headers: { Accept: 'text/html' } });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            page = new DOMParser().parseFromString(await response.text(), 'text/html');

            if (!page.querySelector('[data-canvas]')) {
                throw new Error('No canvas on that page');
            }
        } catch (error) {
            if (error.name !== 'AbortError') {
                window.location.assign(url);
            }

            return;
        }

        if (push) {
            history.pushState(null, '', url);
        }

        shown = pageKey(url);

        if (document.startViewTransition && !reduceMotion.matches) {
            // A skipped animation (say, in a background tab) still swaps; nothing to report.
            document.startViewTransition(() => swapIn(page)).ready.catch(() => {});
        } else {
            swapIn(page);
        }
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

            const url = new URL(link.href);

            // Jumps within the same page (#skill-tree, a heading) stay ordinary links.
            if (!isAreaUrl(url) || pageKey(url) === pageKey(window.location)) {
                return;
            }

            event.preventDefault();
            open(url.href);
        });

        window.addEventListener('popstate', () => {
            if (pageKey(window.location) !== shown) {
                open(window.location.href, { push: false });
            }
        });
    };

    nameNotes();

    // The canvas is started after navigation (it needs `open`), then handed back here.
    const attach = (api) => {
        canvasApi = api;
    };

    return { open, listen, attach };
}
