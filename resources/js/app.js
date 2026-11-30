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
