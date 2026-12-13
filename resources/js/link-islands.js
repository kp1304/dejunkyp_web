/**
 * Awesome links as pixel islands (Night Wires). One island per category lies
 * out in the sea around everything else on the canvas, its links listed on
 * it. A dashed route runs from the harbor (the X near the PC) to each island.
 *
 * Clicking an island's name or its route sails the ship from the harbor to
 * its first link, the camera riding along; clicking a link sails to it. The
 * sign shows the link the ship stopped at, with the way to the next one.
 *
 * Islands sit where they were pinned on /edit/links, else they're placed in
 * the browser from where the PC, switch and notes really are: the same spots
 * on every visit.
 */

const CELL = 28;
const GAP = 160;
const LANE = 90;
const LANE_STEP = 22;
const STOP_SCALE = 0.85;
const STOP_SCALE_NARROW = 0.7;
const NARROW_WIDTH = 1024;

const COLORS = { sand: '#e8d9a8', shore: '#0d0b12', grass: '#1f6f4a', shade: '#185a3c', trunk: '#8a5a2b', palm: '#2fdc6b' };

/**
 * A small seeded random number generator (FNV-1a seed, mulberry32 steps).
 */
const seeded = (text) => {
    let h = 2166136261;

    for (let i = 0; i < text.length; i++) {
        h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    }

    return () => {
        h = (h + 0x6d2b79f5) | 0;
        let t = Math.imul(h ^ (h >>> 15), 1 | h);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const overlaps = (a, b, gap) => a.x1 < b.x2 + gap && b.x1 < a.x2 + gap && a.y1 < b.y2 + gap && b.y1 < a.y2 + gap;

const pathOf = (pts) => `M${pts.map((p) => `${p[0]} ${p[1]}`).join('L')}`;

/**
 * An island's outline, row by row: the first and last column of land. The
 * ends of the island taper and its edges are a little ragged, seeded by name.
 *
 * @return {Array<[number, number]>}
 */
const shapeOf = (slug, cols, rows) => {
    const random = seeded(slug);

    return Array.from({ length: rows }, (_, row) => {
        const fromEnd = Math.min(row, rows - 1 - row);
        const taper = fromEnd === 0 ? 2 : fromEnd === 1 ? 1 : 0;

        return [taper + Math.floor(random() * 2), cols - 1 - taper - Math.floor(random() * 2)];
    });
};

/**
 * The island as SVG: a dark shadow, a sand rim and grass inside, plus a palm
 * tree on the grass at the top right. Whole rows are drawn as one rectangle.
 */
const landOf = (shape) => {
    const rows = shape.length;
    const rect = (col, row, cols, fill, dy = 0) => `<rect x="${col * CELL}" y="${row * CELL + dy}" width="${cols * CELL}" height="${CELL}" fill="${fill}"/>`;
    const shadow = shape.map(([from, to], row) => rect(from, row, to - from + 1, COLORS.shore, 8));
    const sand = shape.map(([from, to], row) => rect(from, row, to - from + 1, COLORS.sand));
    const grass = [];

    for (let row = 1; row < rows - 1; row++) {
        const from = Math.max(shape[row][0] + 1, shape[row - 1][0], shape[row + 1][0]);
        const to = Math.min(shape[row][1] - 1, shape[row - 1][1], shape[row + 1][1]);

        if (to >= from) {
            grass.push(rect(from, row, to - from + 1, row % 2 ? COLORS.grass : COLORS.shade));
        }
    }

    const palmCol = Math.min(shape[1][1], shape[2][1]) - 2;
    const palm = [
        `<rect x="${palmCol * CELL + CELL / 3}" y="${CELL * 1.6}" width="${CELL / 3}" height="${CELL * 1.2}" fill="${COLORS.trunk}"/>`,
        `<rect x="${palmCol * CELL - CELL / 3}" y="${CELL}" width="${CELL * 1.66}" height="${CELL / 2.5}" fill="${COLORS.palm}"/>`,
        `<rect x="${palmCol * CELL + CELL / 6}" y="${CELL * 0.7}" width="${CELL * 0.66}" height="${CELL / 2.5}" fill="${COLORS.palm}"/>`,
    ];

    return [...shadow, ...sand, ...grass, ...palm].join('');
};

export function initLinkIslands(root, canvas, viewport) {
    const world = viewport.querySelector('[data-world]');
    const svg = root.querySelector('[data-routes]');
    const ship = root.querySelector('[data-ship]');
    const sign = viewport.querySelector('[data-sign]');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const harbor = { x: Number(root.dataset.harborX), y: Number(root.dataset.harborY) };
    const islands = [...root.querySelectorAll('[data-island]')];
    const stopsOf = (id) => [...root.querySelectorAll(`[data-stop][data-trail="${CSS.escape(id)}"]`)];
    const islandOf = (id) => islands.find((island) => island.dataset.island === id);

    /** Per island: its box on the canvas, the route to it and on past each link. */
    let trails = {};
    let here = null;
    let voyage = null;
    let followCamera = true;

    // Pins set by hand on /edit/links (saved in links/_placement.json): each island's top-left corner.
    const editing = root.hasAttribute('data-editing');
    const pins = Object.fromEntries(islands
        .filter((island) => island.dataset.pinX !== undefined)
        .map((island) => [island.dataset.island, { x: Number(island.dataset.pinX), y: Number(island.dataset.pinY) }]));

    const boxOf = (element) => ({
        x1: element.offsetLeft,
        y1: element.offsetTop,
        x2: element.offsetLeft + element.offsetWidth,
        y2: element.offsetTop + element.offsetHeight,
    });

    /**
     * Size each island to its longest link and lay its links down the middle,
     * one every other row, zig-zagging a little. Drawn once: only spots change.
     */
    const build = () => {
        islands.forEach((island) => {
            const links = stopsOf(island.dataset.island);
            const widest = Math.max(160, ...links.map((link) => link.offsetWidth));
            const cols = Math.max(10, Math.ceil(widest / CELL) + 5);
            const rows = links.length * 2 + 3;
            const land = island.querySelector('[data-land]');

            island.style.width = `${cols * CELL}px`;
            island.style.height = `${rows * CELL}px`;
            land.setAttribute('width', cols * CELL);
            land.setAttribute('height', rows * CELL + 8);
            land.setAttribute('viewBox', `0 0 ${cols * CELL} ${rows * CELL + 8}`);
            land.innerHTML = landOf(shapeOf(island.dataset.island, cols, rows));

            links.forEach((link, k) => {
                link.style.left = `${(2 + (k % 2)) * CELL}px`;
                link.style.top = `${(2 + k * 2) * CELL + (CELL - link.offsetHeight) / 2}px`;
            });
        });
    };

    /**
     * Where each island goes: its pin, else in a row out at sea below
     * everything else, centred under the harbor, stepping past pinned ones.
     */
    const place = () => {
        const items = [...world.querySelectorAll('[data-pc], [data-switch], [data-node]')].map(boxOf);
        const bottom = Math.max(harbor.y + 60, ...items.map((b) => b.y2));
        const spots = {};
        const taken = [];

        islands.filter((island) => pins[island.dataset.island]).forEach((island) => {
            const pin = pins[island.dataset.island];
            spots[island.dataset.island] = { x1: pin.x, y1: pin.y, x2: pin.x + island.offsetWidth, y2: pin.y + island.offsetHeight };
            taken.push(spots[island.dataset.island]);
        });

        const free = islands.filter((island) => !pins[island.dataset.island]);
        const rowWidth = free.reduce((sum, island) => sum + island.offsetWidth, 0) + GAP * Math.max(0, free.length - 1);
        const top = Math.round(bottom + LANE + islands.length * LANE_STEP + 80);
        let x = Math.round(harbor.x - rowWidth / 2);

        free.forEach((island) => {
            let spot = { x1: x, y1: top, x2: x + island.offsetWidth, y2: top + island.offsetHeight };

            while (taken.some((b) => overlaps(spot, b, GAP))) {
                spot = { ...spot, x1: spot.x1 + 40, x2: spot.x2 + 40 };
            }

            spots[island.dataset.island] = spot;
            taken.push(spot);
            x = spot.x2 + GAP;
        });

        return { spots, bottom };
    };

    /**
     * The route from the harbor to an island, on a grid: down past everything
     * on its own lane, across, then in to the island's nearest shore. The ship
     * carries on from there past each link.
     */
    const routeTo = (box, lane) => {
        const start = [harbor.x, harbor.y];
        const down = [harbor.x, lane];

        // Below the lane: across, then straight down onto its top shore.
        if (box.y1 > lane) {
            const x = clamp(harbor.x, box.x1 + CELL * 2, box.x2 - CELL * 2);

            return [start, down, [x, lane], [x, box.y1 + CELL]];
        }

        const fromLeft = box.x1 > harbor.x;
        const shore = fromLeft ? box.x1 + CELL : box.x2 - CELL;

        // The lane runs into its side.
        if (box.y2 > lane) {
            return [start, down, [shore, lane]];
        }

        // Above the lane: up the water beside it, then in to its side.
        const beside = fromLeft ? box.x1 - CELL * 2 : box.x2 + CELL * 2;
        const middle = Math.round((box.y1 + box.y2) / 2);

        return [start, down, [beside, lane], [beside, middle], [shore, middle]];
    };

    const layOut = () => {
        const { spots, bottom } = place();

        trails = {};
        islands.forEach((island, n) => {
            const id = island.dataset.island;
            const box = spots[id];
            const route = routeTo(box, Math.round(bottom + LANE + n * LANE_STEP));
            const links = stopsOf(id).map((link) => [
                box.x1 + parseFloat(link.style.left) - 10,
                box.y1 + parseFloat(link.style.top) + link.offsetHeight / 2,
            ]);

            island.style.left = `${box.x1}px`;
            island.style.top = `${box.y1}px`;
            island.classList.toggle('is-pinned', Boolean(pins[id]));
            trails[id] = { route, pts: [...route, ...links], first: route.length };
        });

        svg.innerHTML = [
            ...islands.map((island) => {
                const id = island.dataset.island;
                const d = pathOf(trails[id].route);

                return `<g class="nw-route" data-route="${id}" style="--loot: ${island.style.getPropertyValue('--loot')}"><path class="nw-route__line" d="${d}"/><path class="nw-route__hit" d="${d}"/></g>`;
            }),
            '<path class="nw-isles__wake" data-wake d=""/>',
        ].join('');

        root.classList.add('is-placed');
    };

    // Where the camera looks: the middle of the screen, a little high so the sign doesn't cover the stop.
    const cameraOn = (x, y, scale) => {
        const { width, height } = canvas.size();

        return { scale, x: width / 2 - x * scale, y: height * 0.42 - y * scale };
    };

    const stopScale = () => (canvas.size().width < NARROW_WIDTH ? STOP_SCALE_NARROW : STOP_SCALE);

    const placeShip = (x, y, flipped) => {
        ship.hidden = false;
        ship.style.left = `${x}px`;
        ship.style.top = `${y}px`;
        ship.classList.toggle('is-flipped', flipped);
    };

    const pick = (id) => {
        root.classList.toggle('has-pick', id !== null);
        islands.forEach((island) => island.classList.toggle('is-picked', island.dataset.island === id));
        svg.querySelectorAll('[data-route]').forEach((g) => g.classList.toggle('is-picked', g.dataset.route === id));

        if (id) {
            ship.style.setProperty('--loot', islandOf(id).style.getPropertyValue('--loot'));
        }
    };

    const showSign = (id, k) => {
        const stops = stopsOf(id);
        const stop = stops[k];
        const island = islandOf(id);

        root.querySelectorAll('[data-stop].is-here').forEach((s) => s.classList.remove('is-here'));
        stop.classList.add('is-here');

        if (!sign) {
            return;
        }

        sign.style.setProperty('--loot', island.style.getPropertyValue('--loot'));
        sign.querySelector('[data-sign-where]').textContent = `${island.dataset.name.toLowerCase()}/${String(k + 1).padStart(2, '0')} · ${k + 1} of ${stops.length}`;
        sign.querySelector('[data-sign-title]').textContent = stop.querySelector('.nw-isle__title').textContent;
        sign.querySelector('[data-sign-helped]').hidden = !stop.hasAttribute('data-helped');
        sign.querySelector('[data-sign-why]').textContent = stop.dataset.why;
        sign.querySelector('[data-sign-host]').textContent = stop.dataset.host;
        sign.querySelector('[data-sign-go]').href = stop.dataset.url;
        sign.querySelector('[data-sign-prev]').disabled = k === 0;
        sign.querySelector('[data-sign-next]').disabled = k === stops.length - 1;
        sign.hidden = false;
    };

    const closeSign = () => {
        if (voyage) {
            cancelAnimationFrame(voyage);
            voyage = null;
        }

        if (sign) {
            sign.hidden = true;
        }

        here = null;
        ship.hidden = true;
        svg.querySelector('[data-wake]').setAttribute('d', '');
        root.querySelectorAll('[data-stop].is-here').forEach((s) => s.classList.remove('is-here'));
        pick(null);
    };

    /**
     * Sail to link `toK` of island `id`: from the link the ship is at on that
     * island, else from the harbor along the island's route.
     */
    const sail = (id, toK) => {
        const trail = trails[id];
        const targetI = trail ? trail.first + toK : -1;

        if (!trail || !trail.pts[targetI]) {
            return;
        }

        const target = { x: trail.pts[targetI][0], y: trail.pts[targetI][1] };
        const fromI = here && here.id === id ? trail.first + here.k : 0;

        if (voyage) {
            cancelAnimationFrame(voyage);
            voyage = null;
        }

        pick(id);

        const arrive = () => {
            voyage = null;
            here = { id, k: toK };
            svg.querySelector('[data-wake]').setAttribute('d', '');
            placeShip(target.x, target.y, ship.classList.contains('is-flipped'));
            showSign(id, toK);
        };

        const seg = fromI <= targetI ? trail.pts.slice(fromI, targetI + 1) : trail.pts.slice(targetI, fromI + 1).reverse();

        if (reduceMotion || seg.length < 2) {
            canvas.setView(cameraOn(target.x, target.y, stopScale()), true);
            arrive();

            return;
        }

        const run = [0];

        for (let n = 1; n < seg.length; n++) {
            run.push(run[n - 1] + Math.hypot(seg[n][0] - seg[n - 1][0], seg[n][1] - seg[n - 1][1]));
        }

        const total = run[run.length - 1];
        const duration = clamp(900 + total * 0.9, 1400, 4200);
        const dip = Math.min(0.4, total / 6000);
        const start = canvas.view();
        const size = canvas.size();
        const from = [(size.width / 2 - start.x) / start.scale, (size.height * 0.42 - start.y) / start.scale];
        const endScale = stopScale();
        let begun = null;
        let flipped = seg[1][0] < seg[0][0];

        const at = (d) => {
            let j = 1;

            while (j < run.length - 1 && run[j] < d) {
                j++;
            }

            const a = seg[j - 1];
            const b = seg[j];
            const f = (d - run[j - 1]) / (run[j] - run[j - 1] || 1);

            return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, j, dx: b[0] - a[0] };
        };

        followCamera = true;

        const frame = (now) => {
            begun ??= now;
            const p = Math.min(1, (now - begun) / duration);
            const e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
            const pos = at(e * total);

            if (Math.abs(pos.dx) > 6) {
                flipped = pos.dx < 0;
            }

            placeShip(Math.round(pos.x), Math.round(pos.y), flipped);
            svg.querySelector('[data-wake]').setAttribute('d', `${pathOf(seg.slice(0, pos.j))}L${Math.round(pos.x)} ${Math.round(pos.y)}`);

            // The camera rides along: out a little on long legs, back in on arrival.
            if (followCamera) {
                const scale = Math.max(0.3, start.scale + (endScale - start.scale) * e - dip * Math.sin(Math.PI * e));
                const g = Math.min(1, e * 3);
                const lead = g * g * (3 - 2 * g);
                canvas.setView(cameraOn(from[0] + (pos.x - from[0]) * lead, from[1] + (pos.y - from[1]) * lead, scale));
            }

            if (p < 1) {
                voyage = requestAnimationFrame(frame);
            } else {
                arrive();
            }
        };

        placeShip(seg[0][0], seg[0][1], flipped);
        voyage = requestAnimationFrame(frame);
    };

    /**
     * /edit/links: drag an island to pin it, arrow keys nudge the picked one,
     * then save. Every change redraws the routes.
     */
    const startEditing = () => {
        const placer = document.querySelector('[data-placer]');
        const status = placer.querySelector('[data-placer-status]');
        const pickedText = placer.querySelector('[data-placer-picked]');
        const saveButton = placer.querySelector('[data-placer-save]');
        const unpinButton = placer.querySelector('[data-placer-unpin]');
        let selected = null;
        let dirty = false;

        const spotOf = (island) => ({ x: parseFloat(island.style.left), y: parseFloat(island.style.top) });

        const describe = () => {
            const isPinned = selected && pins[selected.dataset.island];

            unpinButton.disabled = !isPinned;
            pickedText.textContent = selected ? `Picked: ${selected.dataset.name} island${isPinned ? ' (pinned)' : ''}` : 'Pick an island.';
            saveButton.disabled = !dirty;
            status.textContent = dirty ? 'Unsaved changes' : status.textContent;
        };

        const changed = () => {
            layOut();
            dirty = true;
            describe();
        };

        const select = (island) => {
            islands.forEach((other) => other.classList.toggle('is-selected', other === island));
            selected = island;
            describe();
        };

        const pin = (island, x, y) => {
            pins[island.dataset.island] = { x: Math.round(x), y: Math.round(y) };
            changed();
        };

        islands.forEach((island) => {
            let drag = null;

            island.tabIndex = 0;

            island.addEventListener('pointerdown', (event) => {
                if (event.button !== 0) {
                    return;
                }

                // Dragging an island moves it, not the canvas.
                event.stopPropagation();
                island.setPointerCapture(event.pointerId);
                select(island);
                drag = { x: event.clientX, y: event.clientY, left: spotOf(island).x, top: spotOf(island).y, moved: false };
            });

            island.addEventListener('pointermove', (event) => {
                if (!drag) {
                    return;
                }

                const scale = canvas.view().scale;
                const dx = (event.clientX - drag.x) / scale;
                const dy = (event.clientY - drag.y) / scale;

                if (!drag.moved && Math.hypot(dx, dy) * scale < 4) {
                    return;
                }

                drag.moved = true;
                island.classList.add('is-dragging');
                island.style.left = `${drag.left + dx}px`;
                island.style.top = `${drag.top + dy}px`;
            });

            const drop = () => {
                if (drag?.moved) {
                    island.classList.remove('is-dragging');
                    pin(island, spotOf(island).x, spotOf(island).y);
                }

                drag = null;
            };

            island.addEventListener('pointerup', drop);
            island.addEventListener('pointercancel', drop);
            island.addEventListener('focus', () => select(island));

            island.addEventListener('keydown', (event) => {
                const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

                if (!moves[event.key]) {
                    return;
                }

                // The canvas would pan on arrow keys; here they nudge the picked island.
                event.preventDefault();
                event.stopPropagation();
                const step = event.shiftKey ? 40 : 8;
                pin(island, spotOf(island).x + moves[event.key][0] * step, spotOf(island).y + moves[event.key][1] * step);
            });
        });

        unpinButton.addEventListener('click', () => {
            delete pins[selected.dataset.island];
            changed();
        });

        placer.querySelector('[data-placer-unpin-all]').addEventListener('click', () => {
            Object.keys(pins).forEach((id) => delete pins[id]);
            changed();
        });

        saveButton.addEventListener('click', async () => {
            saveButton.disabled = true;
            status.textContent = 'Saving…';

            try {
                const response = await fetch(placer.dataset.saveUrl, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': placer.dataset.csrf },
                    body: JSON.stringify({ islands: pins }),
                });

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }

                dirty = false;
                status.textContent = 'Saved to links/_placement.json';
            } catch (error) {
                status.textContent = `Not saved (${error.message}). Try again.`;
            }

            describe();
        });

        placer.addEventListener('pointerdown', (event) => event.stopPropagation());
        placer.addEventListener('wheel', (event) => event.stopPropagation());
        window.addEventListener('beforeunload', (event) => {
            if (dirty) {
                event.preventDefault();
            }
        });

        describe();
    };

    const start = () => {
        build();
        layOut();

        if (editing) {
            startEditing();

            return;
        }

        islands.forEach((island) => {
            island.querySelector('[data-island-name]').addEventListener('click', () => sail(island.dataset.island, 0));
        });

        root.querySelectorAll('[data-stop]').forEach((stop) => {
            stop.addEventListener('click', () => sail(stop.dataset.trail, stopsOf(stop.dataset.trail).indexOf(stop)));
        });

        svg.addEventListener('click', (event) => {
            const route = event.target.closest('[data-route]');

            if (route) {
                sail(route.dataset.route, 0);
            }
        });

        // Tabbing to an island's name or a link brings it into view.
        root.addEventListener('focusin', (event) => {
            const island = event.target.closest('[data-island]');

            if (island && event.target.matches(':focus-visible') && !voyage) {
                const x = parseFloat(island.style.left) + event.target.offsetLeft;
                const y = parseFloat(island.style.top) + event.target.offsetTop;
                canvas.setView(cameraOn(x, y, Math.max(canvas.view().scale, 0.6)), true);
            }
        });

        // Dragging or zooming during a voyage takes the camera back; the ship sails on.
        viewport.addEventListener('pointerdown', (event) => {
            if (voyage && !sign?.contains(event.target)) {
                followCamera = false;
            }
        });
        viewport.addEventListener('wheel', () => (followCamera = false), { passive: true });

        if (sign) {
            // The sign is not part of the canvas: no dragging or zooming from it.
            sign.addEventListener('pointerdown', (event) => event.stopPropagation());
            sign.addEventListener('wheel', (event) => event.stopPropagation());
            sign.querySelector('[data-sign-close]').addEventListener('click', closeSign);
            sign.querySelector('[data-sign-prev]').addEventListener('click', () => here && sail(here.id, here.k - 1));
            sign.querySelector('[data-sign-next]').addEventListener('click', () => here && sail(here.id, here.k + 1));
        }

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && sign && !sign.hidden && !document.querySelector('[data-area-window].is-active-window')) {
                closeSign();
            }
        });
    };

    // Island sizes come from the links' text, so wait for the fonts.
    if (document.fonts?.status === 'loaded') {
        start();
    } else {
        document.fonts.ready.then(start);
    }
}
