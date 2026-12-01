import { initCanvas } from './canvas';
import nightWires from './themes/night-wires';

/**
 * Drawing per theme. A theme without its own entry uses the default.
 */
const drawingThemes = {
    'night-wires': nightWires,
};

const theme = drawingThemes[document.documentElement.dataset.theme] ?? drawingThemes['night-wires'];

document.querySelectorAll('[data-canvas]').forEach((viewport) => {
    initCanvas(viewport, theme);
});

document.querySelectorAll('[data-graph]').forEach((container) => {
    let data;

    try {
        data = JSON.parse(container.dataset.graph);
    } catch {
        return;
    }

    const draw = () => theme.drawGraph(container, data);

    new ResizeObserver(draw).observe(container);
    document.fonts?.ready.then(draw);
});

/**
 * The graph window's enlarge button: grows it over the page, Escape shrinks it.
 */
document.querySelectorAll('[data-graph-window]').forEach((win) => {
    const button = win.querySelector('[data-graph-maximize]');
    const toggle = (open) => {
        win.classList.toggle('is-max', open);
        button.setAttribute('aria-pressed', String(open));
        button.setAttribute('aria-label', open ? 'Shrink site graph' : 'Enlarge site graph');
    };

    button.addEventListener('click', () => toggle(!win.classList.contains('is-max')));
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && win.classList.contains('is-max')) {
            // Escape shrinks the graph only; it must not also close a song window.
            event.stopImmediatePropagation();
            toggle(false);
            button.focus();
        }
    });
});

/**
 * song.window: focus its close link, Escape closes it.
 */
document.querySelectorAll('[data-song-window]').forEach((win) => {
    const close = win.querySelector('[data-song-close]');

    close?.focus();
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && close) {
            window.location.href = close.href;
        }
    });
});

/**
 * Back on the map after closing a song window: focus the song that was open.
 */
if (window.location.hash.startsWith('#song-')) {
    document.getElementById(window.location.hash.slice(1))?.focus();
}

/**
 * Click-to-load YouTube player: nothing from YouTube loads until play is pressed.
 */
document.querySelectorAll('[data-youtube]').forEach((player) => {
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
document.querySelectorAll('[data-skill-view]').forEach((view) => {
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

/**
 * Escape closes the skill tree pop-up or the level history sheet.
 */
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && ['#skill-tree', '#level-history'].includes(window.location.hash)) {
        window.location.hash = '';
    }
});

/**
 * post.detail: focus its close link, Escape closes it.
 */
document.querySelectorAll('[data-post-window]').forEach((win) => {
    const close = win.querySelector('[data-post-close]');

    close?.focus();
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && close) {
            window.location.href = close.href;
        }
    });
});
