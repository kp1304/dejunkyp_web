/**
 * site.graph: the map you get around with. A minimap of the live canvas, the
 * PC, every area's note (or its open window) and each area's notes as small
 * dots, with a frame for what you see.
 *
 * Notes are placed like Obsidian's graph: they push each other apart and hang
 * from their area on a spring, settling in front of you.
 *
 * Desktop: it floats over the canvas. Drag its bar to move it; it never
 * leaves the screen, and the map opens away from the nearest edge (bar in the
 * top half: map below it). Three sizes: just the bar, a small map, a big one.
 * Where it is and its size are kept for the visit. On the map, drag the white
 * frame to move the canvas, drag anywhere else to move the map, scroll to
 * zoom it, double-click to fit it again.
 *
 * Phones and tablets: a bar along the bottom that opens the map as a sheet,
 * half or full screen; picking a place drops it back to the bar.
 */

const DESKTOP = window.matchMedia('(min-width: 1025px)');
const REDUCE_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');
const STORAGE_KEY = 'dejunkyp.site-map';
const EDGE = 8;
const RESIZE_MS = 260;
const SIZES = ['bar', 'map', 'big'];

/** Room around the map's edge (screen pixels) so names and dots fit. */
const MARGIN = 40;
const MARGIN_BIG = 90;

const escapeText = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const remembered = () => {
    try {
        return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) ?? {};
    } catch {
        return {};
    }
};

const pathOf = (url) => {
    const parsed = new URL(url, window.location.origin);

    return parsed.pathname + parsed.search;
};

const boxOf = (element) => ({ x: element.offsetLeft, y: element.offsetTop, w: element.offsetWidth, h: element.offsetHeight });
const centre = (box) => ({ x: box.x + box.w / 2, y: box.y + box.h / 2 });

export function initSiteMap(panel, { canvas, navigation, windows, focusWindow }) {
    const body = panel.querySelector('[data-site-map-body]');
    const bar = panel.querySelector('[data-site-map-bar]');
    const status = panel.querySelector('[data-site-map-status]');
    const sizeButtons = [...panel.querySelectorAll('[data-map-size]')];
    const backdrop = document.querySelector('[data-site-map-backdrop]');
    const world = document.querySelector('[data-world]');
    const notes = JSON.parse(panel.dataset.siteMap ?? '{}').notes ?? [];
    const saved = remembered();

    const state = {
        size: DESKTOP.matches && SIZES.includes(saved.size) ? saved.size : (DESKTOP.matches ? 'map' : 'bar'),
        x: saved.x ?? 16,
        y: saved.y ?? window.innerHeight - 16 - 44,
    };

    /** Fit of the canvas into the map; `look` is the map's own pan and zoom on top. */
    let fit = null;
    let look = { x: 0, y: 0, zoom: 1 };

    /** Everything drawn on the map, in fitted map pixels. */
    let scene = null;

    /** Where each note settled, relative to its area, so redraws don't reshuffle. */
    const settled = new Map();
    let simulation = 0;

    const barHeight = () => (DESKTOP.matches ? 40 : 60);
    const closedHeight = () => barHeight() + (DESKTOP.matches ? 4 : 2);

    const remember = () => {
        try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ size: state.size, x: state.x, y: state.y }));
        } catch {
            // No storage: it just starts in the corner next time.
        }
    };

    const panelSize = () => {
        if (!DESKTOP.matches) {
            const height = state.size === 'bar' ? closedHeight() : state.size === 'map' ? Math.round(window.innerHeight * 0.55) : window.innerHeight;

            return { width: window.innerWidth, height };
        }

        if (state.size === 'big') {
            return { width: Math.min(760, window.innerWidth - EDGE * 2), height: Math.min(540, window.innerHeight - EDGE * 2) };
        }

        return { width: 300, height: state.size === 'map' ? 264 : closedHeight() };
    };

    // The bar stays on screen: inside the left, right, top and bottom edges.
    const clampBar = (x, y, width) => ({
        x: Math.min(Math.max(EDGE, x), window.innerWidth - width - EDGE),
        y: Math.min(Math.max(EDGE, y), window.innerHeight - closedHeight() - EDGE),
    });

    /**
     * Place the panel. The map opens away from the nearest edge; if it still
     * doesn't fit, the whole panel shifts onto the screen, and the bar keeps
     * its own spot for when the map shrinks again.
     */
    const layout = () => {
        const { width, height } = panelSize();

        panel.classList.remove('is-bar', 'is-map', 'is-big');
        panel.classList.add(`is-${state.size}`);
        sizeButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.mapSize === state.size)));
        backdrop.hidden = DESKTOP.matches || state.size === 'bar';

        if (!DESKTOP.matches) {
            panel.classList.remove('is-below');
            panel.style.cssText = `height: ${height}px`;

            return;
        }

        const spot = clampBar(state.x, state.y, width);
        const below = spot.y + closedHeight() / 2 < window.innerHeight / 2;
        let top = below ? spot.y : spot.y + closedHeight() - height;
        top = Math.min(Math.max(EDGE, top), window.innerHeight - height - EDGE);

        panel.classList.toggle('is-below', below);
        panel.style.cssText = `left: ${spot.x}px; top: ${top}px; width: ${width}px; height: ${height}px`;
    };

    // Fitted map pixels -> pixels on the map as you see it (after its pan and zoom).
    const sx = (x) => x * look.zoom + look.x;
    const sy = (y) => y * look.zoom + look.y;

    // The part of the canvas you are looking at.
    const frame = () => {
        if (!scene?.frame || !fit) {
            return;
        }

        const view = canvas.view();
        const { width, height } = canvas.size();
        const left = fit.offsetX + (-view.x / view.scale) * fit.scale;
        const top = fit.offsetY + (-view.y / view.scale) * fit.scale;

        scene.frame.style.left = `${Math.round(sx(left))}px`;
        scene.frame.style.top = `${Math.round(sy(top))}px`;
        scene.frame.style.width = `${Math.round((width / view.scale) * fit.scale * look.zoom)}px`;
        scene.frame.style.height = `${Math.round((height / view.scale) * fit.scale * look.zoom)}px`;
    };

    /**
     * Move everything to where it is now: after a pan or zoom of the map, or
     * a step of the note layout.
     */
    const place = () => {
        if (!scene) {
            return;
        }

        scene.items.forEach((item) => {
            item.element.style.left = `${Math.round(sx(item.x))}px`;
            item.element.style.top = `${Math.round(sy(item.y))}px`;

            // Dots on the right of the map put their name on the left, so it stays on the map.
            if (item.kind === 'note') {
                item.element.classList.toggle('is-flip', sx(item.x) > scene.width * 0.6);
            }
        });

        scene.boxes.forEach((box) => {
            box.element.style.left = `${Math.round(sx(box.x))}px`;
            box.element.style.top = `${Math.round(sy(box.y))}px`;
            box.element.style.width = `${Math.max(6, Math.round(box.w * look.zoom))}px`;
            box.element.style.height = `${Math.max(4, Math.round(box.h * look.zoom))}px`;
        });

        scene.lines.innerHTML = scene.links
            .map((link) => `<path class="${link.className}" d="M${sx(link.from.x)},${sy(link.from.y)} L${sx(link.to.x)},${sy(link.to.y)}"/>`)
            .join('');

        frame();
    };

    /**
     * Obsidian-style placement: notes push each other (and the areas, the PC
     * and their own names) apart and hang from their area on a spring, inside
     * the map. Runs a few steps per frame so you see it settle.
     */
    const simulate = (labels, bounds) => {
        cancelAnimationFrame(simulation);

        const nodes = scene.items;
        const free = nodes.filter((item) => item.kind === 'note');

        if (free.length === 0) {
            return;
        }

        const radius = (item) => {
            if (item.kind === 'area') {
                return 22;
            }

            if (item.kind === 'pc') {
                return 16;
            }

            return labels ? Math.min(64, 8 + item.label.length * 3.2) : 9;
        };

        free.forEach((item) => {
            item.vx = 0;
            item.vy = 0;
        });

        const rest = labels ? 70 : 34;
        const total = 160;
        let tick = 0;

        const step = () => {
            const alpha = 1 - tick / total;

            free.forEach((item) => {
                let fx = 0;
                let fy = 0;

                nodes.forEach((other) => {
                    if (other === item) {
                        return;
                    }

                    const dx = item.x - other.x;
                    const dy = item.y - other.y;
                    const distance = Math.max(1, Math.hypot(dx, dy));
                    const reach = radius(item) + radius(other);

                    if (distance < reach * 2.5) {
                        const push = ((reach * reach) / (distance * distance)) * 0.6;
                        fx += (dx / distance) * push;
                        fy += (dy / distance) * push;
                    }
                });

                const dx = item.anchor.x - item.x;
                const dy = item.anchor.y - item.y;
                const distance = Math.max(1, Math.hypot(dx, dy));
                const pull = (distance - rest) * 0.04;

                fx += (dx / distance) * pull;
                fy += (dy / distance) * pull;

                item.vx = (item.vx + fx * alpha) * 0.6;
                item.vy = (item.vy + fy * alpha) * 0.6;
            });

            free.forEach((item) => {
                item.x = Math.min(bounds.right, Math.max(bounds.left, item.x + item.vx));
                item.y = Math.min(bounds.bottom, Math.max(bounds.top, item.y + item.vy));
            });

            tick++;
        };

        const finish = () => {
            free.forEach((item) => settled.set(item.url, { x: item.x - item.anchor.x, y: item.y - item.anchor.y }));
            place();
        };

        if (REDUCE_MOTION.matches) {
            while (tick < total) {
                step();
            }

            finish();

            return;
        }

        const animate = () => {
            for (let i = 0; i < 5 && tick < total; i++) {
                step();
            }

            place();

            if (tick < total) {
                simulation = requestAnimationFrame(animate);
            } else {
                finish();
            }
        };

        simulation = requestAnimationFrame(animate);
    };

    /**
     * Draw the map: everything on the canvas plus open windows, fitted into
     * the panel. Rebuilt when windows change or the panel changes size.
     */
    const build = () => {
        const open = new Set(navigation.openAreas());
        const pinned = windows();
        const pc = world.querySelector('[data-pc]');
        const areaNodes = [...world.querySelectorAll('[data-node]')];
        const { width, height } = panelSize();
        const bodyWidth = width - 4;
        const bodyHeight = Math.max(60, height - closedHeight());
        const big = state.size === 'big' || !DESKTOP.matches;

        const anchors = {};
        const boxes = [pc ? boxOf(pc) : { x: -50, y: -50, w: 100, h: 100 }];

        areaNodes.forEach((node) => {
            const box = pinned[node.dataset.node] ?? boxOf(node);

            anchors[node.dataset.node] = centre(box);
            boxes.push(boxOf(node), box);
        });

        const left = Math.min(...boxes.map((b) => b.x));
        const top = Math.min(...boxes.map((b) => b.y));
        const right = Math.max(...boxes.map((b) => b.x + b.w));
        const bottom = Math.max(...boxes.map((b) => b.y + b.h));
        const margin = big ? MARGIN_BIG : MARGIN;
        const scale = Math.min((bodyWidth - margin * 2) / (right - left), (bodyHeight - margin * 2) / (bottom - top));

        fit = {
            scale,
            offsetX: (bodyWidth - (right - left) * scale) / 2 - left * scale,
            offsetY: (bodyHeight - (bottom - top) * scale) / 2 - top * scale,
        };

        const mx = (x) => fit.offsetX + x * fit.scale;
        const my = (y) => fit.offsetY + y * fit.scale;
        const pcPoint = pc ? centre(boxOf(pc)) : { x: 0, y: 0 };
        const pcSpot = { x: mx(pcPoint.x), y: my(pcPoint.y) };
        const html = [];

        Object.keys(pinned).forEach((area) => {
            const title = areaNodes.find((node) => node.dataset.node === area)?.querySelector('.nw-note__title')?.textContent.trim() ?? area;

            html.push(`<button type="button" class="nw-map__window" data-map-area="${escapeText(area)}" data-box="${escapeText(area)}" aria-label="Fly to the ${escapeText(title)} window"></button>`);
        });

        html.push('<button type="button" class="nw-map__pc" data-map-pc aria-label="Back to the PC"><i></i></button>');

        notes.forEach((note, i) => {
            if (!anchors[note.area]) {
                return;
            }

            const shown = open.has(note.area) && pathOf(note.url) === pathOf(navigation.pageOf(note.area) ?? '');

            html.push(`<button type="button" class="nw-map__note${shown ? ' is-shown' : ''}" data-map-note="${escapeText(note.area)}" data-url="${escapeText(note.url)}" data-index="${i}"
                aria-label="Open ${escapeText(note.label)}" title="${escapeText(note.label)}"><i></i><span>${escapeText(note.label)}</span></button>`);
        });

        areaNodes.forEach((node) => {
            const area = node.dataset.node;
            const title = node.querySelector('.nw-note__title')?.textContent.trim() ?? area;

            html.push(`<button type="button" class="nw-map__area${open.has(area) ? ' is-open' : ''}" data-map-area="${escapeText(area)}" data-url="${escapeText(node.getAttribute('href') ?? '')}"
                aria-label="${open.has(area) ? 'Go to the open' : 'Go to'} ${escapeText(title)}" style="--area: var(--color-dj-${escapeText(node.dataset.tape ?? 'blue')})"><i></i><span>${escapeText(title)}</span></button>`);
        });

        if (DESKTOP.matches) {
            html.push('<div class="nw-map__frame" data-site-map-frame aria-hidden="true"></div>');
        }

        body.innerHTML = `<svg class="nw-map__lines" aria-hidden="true"></svg>${html.join('')}`;

        const items = [{ kind: 'pc', element: body.querySelector('[data-map-pc]'), x: pcSpot.x, y: pcSpot.y }];
        const links = [];
        const areaSpots = {};

        areaNodes.forEach((node) => {
            const area = node.dataset.node;
            const spot = { x: mx(anchors[area].x), y: my(anchors[area].y) };

            areaSpots[area] = spot;
            items.push({ kind: 'area', element: body.querySelector(`.nw-map__area[data-map-area="${CSS.escape(area)}"]`), x: spot.x, y: spot.y });
            links.push({ from: pcSpot, to: spot, className: `${open.has(area) ? 'is-open' : ''} ${node.dataset.wire === 'treasure' ? 'is-dashed' : ''}` });
        });

        // Notes start where they settled last time, else on a fan away from the PC.
        const placed = {};

        body.querySelectorAll('.nw-map__note').forEach((element) => {
            const note = notes[Number(element.dataset.index)];
            const anchor = areaSpots[note.area];
            const count = notes.filter((other) => other.area === note.area).length;
            const index = (placed[note.area] = (placed[note.area] ?? -1) + 1);
            const known = settled.get(note.url);
            const angle = Math.atan2(anchor.y - pcSpot.y, anchor.x - pcSpot.x);
            const spread = count > 1 ? angle - 1.2 + (2.4 * index) / (count - 1) : angle;
            const start = known
                ? { x: anchor.x + known.x, y: anchor.y + known.y }
                : { x: anchor.x + Math.cos(spread) * 40, y: anchor.y + Math.sin(spread) * 40 };
            const item = { kind: 'note', element, url: note.url, label: note.label, anchor, x: start.x, y: start.y };

            items.push(item);
            links.push({ from: anchor, to: item, className: 'is-note' });
        });

        const boxItems = Object.entries(pinned).map(([area, box]) => ({
            element: body.querySelector(`[data-box="${CSS.escape(area)}"]`),
            x: mx(box.x),
            y: my(box.y),
            w: box.w * fit.scale,
            h: box.h * fit.scale,
        }));

        scene = { width: bodyWidth, items, boxes: boxItems, links, lines: body.querySelector('.nw-map__lines'), frame: body.querySelector('[data-site-map-frame]') };

        const shownAreas = navigation.openAreas();
        const last = shownAreas[shownAreas.length - 1];

        status.textContent = DESKTOP.matches
            ? (shownAreas.length > 0 ? `· ${shownAreas.length} open` : '')
            : (last ? `· ${body.querySelector(`.nw-map__area[data-map-area="${CSS.escape(last)}"] span`)?.textContent ?? ''}` : '· canvas');

        place();
        simulate(big, { left: 6, top: 6, right: bodyWidth - 6, bottom: bodyHeight - 6 });
    };

    /**
     * A new size: the map fades out while the panel resizes, then is drawn
     * again for the new size and fades back in. The map's own pan and zoom
     * start over.
     */
    let resizing = 0;

    const setSize = (size) => {
        state.size = size;
        look = { x: 0, y: 0, zoom: 1 };
        panel.classList.add('is-resizing');
        layout();
        clearTimeout(resizing);
        resizing = setTimeout(() => {
            if (state.size !== 'bar') {
                build();
            }

            panel.classList.remove('is-resizing');
        }, REDUCE_MOTION.matches ? 0 : RESIZE_MS);

        if (DESKTOP.matches) {
            remember();
        }
    };

    const afterPick = () => {
        if (!DESKTOP.matches && state.size !== 'bar') {
            setSize('bar');
        }
    };

    // Picking places on the map.
    body.addEventListener('click', (event) => {
        const target = event.target.closest('button');

        if (!target) {
            return;
        }

        if (target.hasAttribute('data-map-pc')) {
            if (DESKTOP.matches) {
                canvas.goHome();
            } else if (navigation.openAreas().length > 0) {
                navigation.open('/');
            }
        } else if (target.dataset.mapNote) {
            const area = target.dataset.mapNote;

            if (DESKTOP.matches && navigation.openAreas().includes(area)) {
                focusWindow(canvas, area);
            }

            navigation.open(target.dataset.url);
        } else if (target.dataset.mapArea) {
            const area = target.dataset.mapArea;
            const url = body.querySelector(`.nw-map__area[data-map-area="${CSS.escape(area)}"]`)?.dataset.url;

            if (navigation.openAreas().includes(area)) {
                if (DESKTOP.matches) {
                    focusWindow(canvas, area);
                }

                navigation.raise(area);
            } else if (DESKTOP.matches || !url) {
                canvas.focusNode(area);
            } else {
                navigation.open(url);
            }
        }

        afterPick();
    });

    /**
     * Dragging on the map. Starting inside the white frame moves the canvas
     * (the frame follows the pointer); starting anywhere else moves the map
     * itself. A click without a drag still picks what's under it, and a click
     * on empty map jumps the canvas there.
     */
    const toWorld = (event) => {
        const rect = body.getBoundingClientRect();
        const x = (event.clientX - rect.left - look.x) / look.zoom;
        const y = (event.clientY - rect.top - look.y) / look.zoom;

        return { x: (x - fit.offsetX) / fit.scale, y: (y - fit.offsetY) / fit.scale };
    };

    const centreCanvasOn = (event) => {
        const point = toWorld(event);
        const view = canvas.view();
        const { width, height } = canvas.size();

        canvas.setView({ scale: view.scale, x: width / 2 - point.x * view.scale, y: height / 2 - point.y * view.scale });
    };

    const insideFrame = (event) => {
        const rect = scene?.frame?.getBoundingClientRect();

        return Boolean(rect) && event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    };

    let press = null;
    let dragged = false;

    body.addEventListener('pointerdown', (event) => {
        if (!fit || event.button !== 0) {
            return;
        }

        press = {
            x: event.clientX,
            y: event.clientY,
            id: event.pointerId,
            look: { ...look },
            moves: DESKTOP.matches && insideFrame(event) ? 'canvas' : 'map',
            onButton: Boolean(event.target.closest('button')),
            dragging: false,
        };
    });

    body.addEventListener('pointermove', (event) => {
        if (!press) {
            return;
        }

        if (!press.dragging && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 4) {
            press.dragging = true;
            body.setPointerCapture(press.id);
            panel.classList.add(press.moves === 'canvas' ? 'is-moving-canvas' : 'is-moving-map');
        }

        if (!press.dragging) {
            return;
        }

        if (press.moves === 'canvas') {
            centreCanvasOn(event);
        } else {
            look = { ...press.look, x: press.look.x + event.clientX - press.x, y: press.look.y + event.clientY - press.y };
            place();
        }
    });

    const release = (event) => {
        if (!press) {
            return;
        }

        if (press.dragging) {
            dragged = true;
        } else if (DESKTOP.matches && !press.onButton && event.type === 'pointerup') {
            centreCanvasOn(event);
        }

        panel.classList.remove('is-moving-canvas', 'is-moving-map');
        press = null;
    };

    body.addEventListener('pointerup', release);
    body.addEventListener('pointercancel', release);

    // A drag that ends over a dot or a box must not also click it.
    body.addEventListener('click', (event) => {
        if (dragged) {
            dragged = false;
            event.stopImmediatePropagation();
        }
    }, true);

    // Scroll on the map zooms the map (around the pointer), not the canvas.
    body.addEventListener('wheel', (event) => {
        if (!scene) {
            return;
        }

        event.preventDefault();

        const rect = body.getBoundingClientRect();
        const px = event.clientX - rect.left;
        const py = event.clientY - rect.top;
        const zoom = Math.min(4, Math.max(0.5, look.zoom * Math.exp(-event.deltaY * 0.0015)));

        look = { zoom, x: px - ((px - look.x) * zoom) / look.zoom, y: py - ((py - look.y) * zoom) / look.zoom };
        place();
    }, { passive: false });

    // Double-click on empty map: fit it again.
    body.addEventListener('dblclick', (event) => {
        if (event.target.closest('button')) {
            return;
        }

        look = { x: 0, y: 0, zoom: 1 };
        place();
    });

    // Desktop: drag the bar to move the panel. Phones: tap the bar for more map.
    let moving = null;

    bar.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || event.target.closest('button, a')) {
            return;
        }

        if (!DESKTOP.matches) {
            setSize(SIZES[(SIZES.indexOf(state.size) + 1) % SIZES.length]);

            return;
        }

        const rect = panel.getBoundingClientRect();
        const barTop = panel.classList.contains('is-below') ? rect.top : rect.bottom - closedHeight();

        moving = { x: event.clientX, y: event.clientY, left: rect.left, top: barTop };
        bar.setPointerCapture(event.pointerId);
        panel.classList.add('is-moving');
        event.preventDefault();
    });

    bar.addEventListener('pointermove', (event) => {
        if (!moving) {
            return;
        }

        const spot = clampBar(moving.left + event.clientX - moving.x, moving.top + event.clientY - moving.y, panelSize().width);

        state.x = spot.x;
        state.y = spot.y;
        layout();
    });

    const stopMoving = () => {
        if (!moving) {
            return;
        }

        moving = null;
        panel.classList.remove('is-moving');
        remember();
    };

    bar.addEventListener('pointerup', stopMoving);
    bar.addEventListener('pointercancel', stopMoving);

    sizeButtons.forEach((button) => {
        button.addEventListener('click', () => setSize(button.dataset.mapSize));
    });

    backdrop.addEventListener('click', () => setSize('bar'));

    // Escape: a phone's sheet goes back to the bar, a big map to the small one.
    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || state.size === 'bar' || (DESKTOP.matches && state.size !== 'big')) {
            return;
        }

        if (DESKTOP.matches && !panel.contains(document.activeElement)) {
            return;
        }

        event.stopImmediatePropagation();
        setSize(DESKTOP.matches ? 'map' : 'bar');
    }, true);

    canvas.watch(frame);
    navigation.watch(() => {
        if (state.size !== 'bar') {
            build();
        }
    });

    // Crossing between desktop and phone size: start over as that layout.
    DESKTOP.addEventListener('change', () => {
        state.size = DESKTOP.matches ? (SIZES.includes(saved.size) ? saved.size : 'map') : 'bar';
        look = { x: 0, y: 0, zoom: 1 };
        layout();
        build();
    });

    // A resized browser: keep the size, place and draw again.
    window.addEventListener('resize', () => {
        layout();

        if (state.size !== 'bar') {
            build();
        }
    });

    layout();
    build();
}
