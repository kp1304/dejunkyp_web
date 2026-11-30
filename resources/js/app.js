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
    const data = JSON.parse(container.dataset.graph);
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
            toggle(false);
            button.focus();
        }
    });
});
