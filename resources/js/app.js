import { initCanvas } from './canvas';
import nightWires from './themes/night-wires';

/**
 * Wire drawing per theme. A theme without its own entry uses the default.
 */
const wireThemes = {
    'night-wires': nightWires,
};

const themeKey = document.documentElement.dataset.theme;

document.querySelectorAll('[data-canvas]').forEach((viewport) => {
    initCanvas(viewport, wireThemes[themeKey] ?? wireThemes['night-wires']);
});
