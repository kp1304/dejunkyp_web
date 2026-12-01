import { initAreaNavigation } from './area-navigation';
import { focusWindow, forgetPinnedWindow, initAreaWindow, pinnedWindows } from './area-window';
import { initCanvas } from './canvas';
import nightWires from './themes/night-wires';

/**
 * Drawing per theme. A theme without its own entry uses the default.
 */
const drawingThemes = {
    'night-wires': nightWires,
};

const theme = drawingThemes[document.documentElement.dataset.theme] ?? drawingThemes['night-wires'];

/**
 * Everything that lives in one area's window. It runs for each window, on
 * page load or when it is opened; `signal` aborts when that window goes,
 * removing the listeners it put on the document. Several windows can be open:
 * keys like Escape only act on the one in use (on top).
 */
const initWindow = (root, signal, canvas) => {
    const inUse = () => root.classList.contains('is-active-window');

    if (canvas) {
        initAreaWindow(root, canvas, signal);
    }

    root.querySelectorAll('[data-graph]').forEach((container) => {
        let data;

        try {
            data = JSON.parse(container.dataset.graph);
        } catch {
            return;
        }

        const draw = () => theme.drawGraph(container, data);
        const observer = new ResizeObserver(draw);

        observer.observe(container);
        signal.addEventListener('abort', () => observer.disconnect());
        document.fonts?.ready.then(draw);
    });

    /**
     * The graph window's enlarge button: grows it over the page, Escape shrinks it.
     */
    root.querySelectorAll('[data-graph-window]').forEach((win) => {
        const button = win.querySelector('[data-graph-maximize]');
        const toggle = (open) => {
            win.classList.toggle('is-max', open);
            button.setAttribute('aria-pressed', String(open));
            button.setAttribute('aria-label', open ? 'Shrink site graph' : 'Enlarge site graph');
        };

        button.addEventListener('click', () => toggle(!win.classList.contains('is-max')));
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && inUse() && win.classList.contains('is-max')) {
                // Escape shrinks the graph only; it must not also close a song window.
                event.stopImmediatePropagation();
                toggle(false);
                button.focus();
            }
        }, { signal });
    });

    /**
     * song.window and post.detail: focus their close link, Escape closes them.
     */
    root.querySelectorAll('[data-song-window], [data-post-window]').forEach((win) => {
        const close = win.querySelector('[data-song-close], [data-post-close]');

        close?.focus();
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && inUse() && close) {
                close.click();
            }
        }, { signal });
    });

    /**
     * Back on the map after closing a song window: focus the song that was open.
     */
    if (window.location.hash.startsWith('#song-')) {
        root.querySelector(`[id="${CSS.escape(window.location.hash.slice(1))}"]`)?.focus();
    }

    /**
     * Click-to-load YouTube player: nothing from YouTube loads until play is pressed.
     */
    root.querySelectorAll('[data-youtube]').forEach((player) => {
        player.querySelector('[data-youtube-play]')?.addEventListener('click', () => {
            const frame = document.createElement('iframe');

            frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(player.dataset.youtube)}?autoplay=1`;
            frame.title = 'YouTube player';
            frame.allow = 'autoplay; encrypted-media; picture-in-picture';
            frame.allowFullscreen = true;
            player.replaceChildren(frame);
            frame.focus();
        });
    });

    /**
     * Blog skill tree. From 1024px down it is the page: drag anywhere to look
     * around, like the home canvas. The view starts on the filtered skill's branch.
     */
    root.querySelectorAll('[data-skill-view]').forEach((view) => {
        const world = view.querySelector('[data-skill-world]');
        const recenter = view.querySelector('[data-skill-recenter]');
        const sliding = window.matchMedia('(max-width: 1024px)');
        let pan = { x: -Number(view.dataset.focusX || 0), y: -Number(view.dataset.focusY || 0) };
        let drag = null;
        let moved = false;

        const apply = (glide = false) => {
            world.classList.toggle('is-gliding', glide);
            world.style.setProperty('--pan-x', `${pan.x}px`);
            world.style.setProperty('--pan-y', `${pan.y}px`);
        };

        apply();
        recenter.hidden = false;

        view.addEventListener('dragstart', (event) => event.preventDefault());

        view.addEventListener('pointerdown', (event) => {
            if (!sliding.matches || event.button !== 0) {
                return;
            }

            drag = { x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y };
            moved = false;
        });

        view.addEventListener('pointermove', (event) => {
            if (!drag) {
                return;
            }

            const dx = event.clientX - drag.x;
            const dy = event.clientY - drag.y;

            if (!moved && Math.hypot(dx, dy) < 6) {
                return;
            }

            if (!moved) {
                moved = true;
                view.setPointerCapture(event.pointerId);
                view.classList.add('is-dragging');
            }

            pan = { x: drag.panX + dx, y: drag.panY + dy };
            apply();
        });

        const stop = () => {
            drag = null;
            view.classList.remove('is-dragging');
        };

        view.addEventListener('pointerup', stop);
        view.addEventListener('pointercancel', stop);

        // A drag that ends on a card must not open it.
        view.addEventListener('click', (event) => {
            if (moved) {
                event.preventDefault();
                event.stopPropagation();
                moved = false;
            }
        }, true);

        recenter.addEventListener('click', () => {
            pan = { x: 0, y: 0 };
            apply(true);
        });

        // Tabbing to a card or skill brings it into view.
        view.addEventListener('focusin', (event) => {
            const spot = event.target.closest('[style*="--x"]');

            if (!sliding.matches || !spot) {
                return;
            }

            view.scrollTo(0, 0);
            pan = { x: -parseFloat(spot.style.getPropertyValue('--x')), y: -parseFloat(spot.style.getPropertyValue('--y')) };
            apply(true);
        });
    });
};

/**
 * Escape closes the skill tree pop-up or the level history sheet.
 */
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && ['#skill-tree', '#level-history'].includes(window.location.hash)) {
        window.location.hash = '';
    }
});

let canvas = null;
const scopes = new Map();

const startWindow = (win) => {
    const scope = new AbortController();

    scopes.set(win, scope);
    initWindow(win, scope.signal, canvas);
};

const stopWindow = (win) => {
    scopes.get(win)?.abort();
    scopes.delete(win);
};

/**
 * The canvas stays for the whole visit; area windows open on it, several at
 * once, without the canvas ever reloading.
 */
const viewport = document.querySelector('[data-canvas]');

if (viewport) {
    const navigation = initAreaNavigation(viewport, { startWindow, stopWindow, forgetWindow: forgetPinnedWindow, focusWindow });

    canvas = initCanvas(viewport, theme, { open: navigation.open, windows: pinnedWindows });
    navigation.attach(canvas);
    navigation.listen();
}

document.querySelectorAll('[data-area-window]').forEach(startWindow);
canvas?.redraw();
