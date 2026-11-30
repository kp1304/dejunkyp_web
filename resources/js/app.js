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
