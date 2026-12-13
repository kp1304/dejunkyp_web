/**
 * Theme-independent infinite canvas: drag to pan, wheel or pinch to zoom,
 * arrow keys and +/- on the keyboard, and "fly to" buttons. Each theme
 * supplies its own drawWires(svg, world) to draw the wires between items.
 */

const MIN_SCALE = 0.25;
const MAX_SCALE = 2.2;
const DOCK_SPACE = 96;
const HEADER_SPACE = 16;
const NARROW_WIDTH = 640;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function initCanvas(viewport, theme, { open = (href) => location.assign(href), windows = () => ({}) } = {}) {
    const world = viewport.querySelector('[data-world]');
    const wires = viewport.querySelector('[data-wires]');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dotSize = 22;

    let view = { x: 0, y: 0, scale: 1 };
    let hasInteracted = false;
    const watchers = new Set();

    const apply = (animate = false) => {
        const flying = animate && !reduceMotion;

        world.classList.toggle('is-flying', flying);
        world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
        watchers.forEach((watcher) => watcher(view, flying));
        viewport.style.backgroundPosition = `${view.x}px ${view.y}px`;
        viewport.style.backgroundSize = `${dotSize * view.scale}px ${dotSize * view.scale}px`;
    };

    const boxOf = (element) => ({
        x: element.offsetLeft,
        y: element.offsetTop,
        w: element.offsetWidth,
        h: element.offsetHeight,
    });

    // The view that fits these elements on screen, at most at maxScale.
    const viewToFit = (elements, maxScale = 1) => {
        const boxes = elements.map(boxOf);
        const left = Math.min(...boxes.map((b) => b.x));
        const top = Math.min(...boxes.map((b) => b.y));
        const right = Math.max(...boxes.map((b) => b.x + b.w));
        const bottom = Math.max(...boxes.map((b) => b.y + b.h));
        const padding = 40;
        const width = viewport.clientWidth;
        const height = viewport.clientHeight - DOCK_SPACE - HEADER_SPACE;
        const scale = clamp(
            Math.min((width - padding * 2) / (right - left), (height - padding * 2) / (bottom - top)),
            MIN_SCALE,
            maxScale,
        );

        return {
            scale,
            x: width / 2 - ((left + right) / 2) * scale,
            y: HEADER_SPACE + height / 2 - ((top + bottom) / 2) * scale,
        };
    };

    const fitTo = (elements, animate, maxScale = 1) => {
        view = viewToFit(elements, maxScale);
        apply(animate);
    };

    // Wide screens see everything at once. Phones start on the PC, with wires leading off-screen to explore.
    const goHome = (animate) => {
        if (viewport.clientWidth < NARROW_WIDTH) {
            fitTo([world.querySelector('[data-pc]')], animate, 0.62);
        } else {
            fitTo([...world.querySelectorAll('[data-pc], [data-switch], [data-node], [data-treasure]')], animate);
        }
    };

    const focusNode = (slug, animate = true) => {
        const node = world.querySelector(`[data-node="${CSS.escape(slug)}"]`);

        if (!node) {
            return;
        }

        hasInteracted = true;
        fitTo([node], animate, 1.3);
        node.focus({ preventScroll: true });
        history.replaceState(null, '', `#${slug}`);
    };

    const zoomAt = (pointX, pointY, nextScale) => {
        const scale = clamp(nextScale, MIN_SCALE, MAX_SCALE);

        view = {
            scale,
            x: pointX - ((pointX - view.x) * scale) / view.scale,
            y: pointY - ((pointY - view.y) * scale) / view.scale,
        };
        apply();
    };

    // Dragging and pinching
    const pointers = new Map();
    let drag = null;
    let pinch = null;

    const startDrag = (pointer) => {
        drag = { x: pointer.x, y: pointer.y, viewX: view.x, viewY: view.y, moved: false };
    };

    viewport.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) {
            return;
        }

        pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        world.classList.remove('is-flying');

        if (pointers.size === 2) {
            const [a, b] = [...pointers.values()];
            pinch = { distance: Math.hypot(a.x - b.x, a.y - b.y), scale: view.scale };
            viewport.setPointerCapture(event.pointerId);
        } else {
            startDrag(pointers.get(event.pointerId));
        }
    });

    viewport.addEventListener('pointermove', (event) => {
        if (!pointers.has(event.pointerId)) {
            return;
        }

        pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

        if (pinch && pointers.size === 2) {
            const [a, b] = [...pointers.values()];
            const rect = viewport.getBoundingClientRect();
            const distance = Math.hypot(a.x - b.x, a.y - b.y);
            zoomAt((a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top, (pinch.scale * distance) / pinch.distance);
            hasInteracted = true;

            return;
        }

        if (!drag) {
            return;
        }

        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;

        // Only capture once it is a real drag, so plain clicks still reach buttons.
        if (!drag.moved && Math.hypot(dx, dy) > 4) {
            drag.moved = true;
            hasInteracted = true;
            viewport.setPointerCapture(event.pointerId);
            viewport.classList.add('is-dragging');
        }

        if (drag.moved) {
            view.x = drag.viewX + dx;
            view.y = drag.viewY + dy;
            apply();
        }
    });

    const endPointer = (event) => {
        pointers.delete(event.pointerId);

        if (pointers.size < 2) {
            pinch = null;
        }

        if (pointers.size === 1) {
            startDrag([...pointers.values()][0]);
            drag.moved = true;
        }

        if (pointers.size === 0) {
            drag = null;
            viewport.classList.remove('is-dragging');
        }
    };

    viewport.addEventListener('pointerup', endPointer);
    viewport.addEventListener('pointercancel', endPointer);

    viewport.addEventListener(
        'wheel',
        (event) => {
            event.preventDefault();
            hasInteracted = true;
            world.classList.remove('is-flying');

            if (event.ctrlKey || event.deltaX === 0) {
                const rect = viewport.getBoundingClientRect();
                zoomAt(event.clientX - rect.left, event.clientY - rect.top, view.scale * Math.exp(-event.deltaY * 0.0015));
            } else {
                view.x -= event.deltaX;
                view.y -= event.deltaY;
                apply();
            }
        },
        { passive: false },
    );

    viewport.addEventListener('keydown', (event) => {
        const step = 80;
        const center = [viewport.clientWidth / 2, viewport.clientHeight / 2];
        const moves = {
            ArrowLeft: () => (view.x += step),
            ArrowRight: () => (view.x -= step),
            ArrowUp: () => (view.y += step),
            ArrowDown: () => (view.y -= step),
        };

        if (moves[event.key]) {
            moves[event.key]();
            apply();
        } else if (event.key === '+' || event.key === '=') {
            zoomAt(...center, view.scale * 1.2);
        } else if (event.key === '-') {
            zoomAt(...center, view.scale / 1.2);
        } else if (event.key === '0' || event.key === 'Home') {
            goHome(true);
        } else {
            return;
        }

        hasInteracted = true;
        event.preventDefault();
    });

    document.addEventListener('click', (event) => {
        const target = event.target.closest('[data-focus]');

        if (!target) {
            return;
        }

        if (target.matches('a[href]')) {
            // Follow the wire: the note lifts off the canvas, then its window opens.
            event.preventDefault();
            target.classList.add('is-lifting');
            setTimeout(() => open(target.href), reduceMotion ? 0 : 220);
        } else {
            focusNode(target.dataset.focus);
        }
    });

    // Hovering a note makes its wire react too.
    world.querySelectorAll('[data-node]').forEach((node) => {
        const wireFor = () => wires.querySelector(`[data-wire-for="${CSS.escape(node.dataset.node)}"]`);
        node.addEventListener('pointerenter', () => wireFor()?.classList.add('is-hot'));
        node.addEventListener('pointerleave', () => wireFor()?.classList.remove('is-hot'));
    });

    // Wires of open windows stretch on into their window.
    const draw = () => theme.drawWires(wires, world, windows());

    const start = () => {
        draw();
        goHome(false);

        const slug = decodeURIComponent(location.hash.slice(1));

        // Coming back from a vault: land on its note straight away, so the
        // window shrinks into the note instead of the camera flying after it.
        if (slug) {
            focusNode(slug, false);
        }
    };

    new ResizeObserver(() => {
        if (!hasInteracted) {
            goHome(false);
        }
    }).observe(viewport);

    start();
    document.fonts?.ready.then(() => {
        draw();

        if (!hasInteracted) {
            goHome(false);
        }
    });

    /**
     * For things pinned to the canvas (an area's window): follow the camera,
     * move it, and find where a note sits in canvas coordinates.
     */
    return {
        redraw: draw,
        view: () => view,
        size: () => ({ width: viewport.clientWidth, height: viewport.clientHeight }),
        goHome: () => {
            hasInteracted = false;
            goHome(true);
        },
        focusNode: (slug) => focusNode(slug),
        // The view that shows a note, without moving there: pass it to setView.
        viewOnNode: (slug) => {
            const node = world.querySelector(`[data-node="${CSS.escape(slug)}"]`);

            return node ? viewToFit([node]) : null;
        },
        setView: (next, animate = false) => {
            hasInteracted = true;
            view = { ...next };
            apply(animate);
        },
        watch: (watcher) => {
            watchers.add(watcher);

            return () => watchers.delete(watcher);
        },
        // The box around everything matching the selector, in canvas coordinates.
        boxOf: (selector) => {
            const boxes = [...world.querySelectorAll(selector)].map(boxOf);

            if (boxes.length === 0) {
                return null;
            }

            const left = Math.min(...boxes.map((b) => b.x));
            const top = Math.min(...boxes.map((b) => b.y));

            return {
                x: left,
                y: top,
                w: Math.max(...boxes.map((b) => b.x + b.w)) - left,
                h: Math.max(...boxes.map((b) => b.y + b.h)) - top,
            };
        },
    };
}
