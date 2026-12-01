/**
 * Night Wires: draws three kinds of wire from the PC.
 *  - lan:      tidy right-angle cables through the network switch
 *  - tangle:   curvy cables that loop and cross
 *  - treasure: a dashed map path to the X mark
 */

const boxOf = (element) => ({
    x: element.offsetLeft,
    y: element.offsetTop,
    w: element.offsetWidth,
    h: element.offsetHeight,
});

const wire = (slug, style, d, color) => `
    <g class="nw-wire nw-wire--${style}" data-wire-for="${slug}" style="--wire: var(--color-dj-${color})">
        <path class="nw-wire__hit" d="${d}"/>
        <path class="nw-wire__outline" d="${d}"/>
        <path class="nw-wire__core" d="${d}"/>
        ${style === 'lan' ? `<path class="nw-wire__packets" d="${d}"/>` : ''}
    </g>`;

const tangle = (sx, sy, ex, ey, bend) => {
    const mx = (sx + ex) / 2;
    const my = (sy + ey) / 2;

    return `M${sx},${sy} C${sx - 90 * bend},${sy + 110 * bend} ${mx + 110 * bend},${my + 100} ${mx},${my} `
        + `S${mx - 120 * bend},${my - 80} ${mx - 30 * bend},${my + 50} S${ex + 90},${ey + 70 * bend} ${ex},${ey}`;
};

/**
 * Carry on a wire from where its note sits to the nearest edge of the note's
 * open window, curving out the way the wire was heading.
 */
const stretch = (fromX, fromY, heading, box) => {
    const x = Math.min(Math.max(fromX, box.x), box.x + box.w);
    const y = Math.min(Math.max(fromY, box.y), box.y + box.h);
    const length = Math.hypot(fromX - x, fromY - y) || 1;
    const reach = Math.min(240, length / 2);

    return ` C${fromX + heading * reach},${fromY} ${x + ((fromX - x) / length) * reach},${y + ((fromY - y) / length) * reach} ${x},${y}`;
};

const escapeText = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export default {
    /**
     * Whole-site graph, laid out like the canvas: the PC in the middle and
     * each area in the direction its note sits from the PC (Projects up
     * right, About me up left...). An area's notes fan out further along
     * that same direction. The current note is orange and its wires light up.
     */
    drawGraph(container, data) {
        const W = container.clientWidth;
        const H = container.clientHeight;

        if (!W) {
            return;
        }

        const roomy = W > 560;
        const childrenOf = (id) => data.nodes.filter((n) => n.parent === id);
        const areas = data.nodes.filter((n) => n.kind === 'area');
        const here = data.current;
        const currentArea = here.split('/')[0];
        const cx = W / 2;
        const cy = H / 2;
        const pos = { pc: [cx, cy] };
        const hoverLabel = new Set();

        // Canvas note corners -> directions from the PC (notes are ~260x160).
        const fallback = (i) => [Math.cos((i / areas.length) * 2 * Math.PI), Math.sin((i / areas.length) * 2 * Math.PI)];
        const direction = (area, i) => {
            const [x, y] = data.layout?.[area.id] ?? [];

            return x === undefined ? fallback(i) : [x + 130, y + 80];
        };
        const vectors = areas.map(direction);
        const reachX = Math.max(...vectors.map(([x]) => Math.abs(x)), 1);
        const reachY = Math.max(...vectors.map(([, y]) => Math.abs(y)), 1);
        const fit = (x, y, k) => [cx + (x / reachX) * (W / 2 - 14) * k, cy + (y / reachY) * (H / 2 - 14) * k];
        const clamp = ([x, y]) => [Math.min(W - 8, Math.max(8, x)), Math.min(H - 8, Math.max(8, y))];

        areas.forEach((area, i) => {
            const [vx, vy] = vectors[i];
            pos[area.id] = fit(vx, vy, 0.5);

            const angle = Math.atan2(pos[area.id][1] - cy, pos[area.id][0] - cx);
            const notes = childrenOf(area.id);
            const isCurrent = area.id === currentArea;
            const arc = Math.min(Math.PI * 0.9, 0.22 * notes.length);
            const reach = Math.min(W, H) * (isCurrent ? 0.3 : 0.2);

            notes.forEach((note, j) => {
                const spread = notes.length > 1 ? angle - arc / 2 + (arc * j) / (notes.length - 1) : angle;
                const stagger = notes.length > 6 && j % 2 ? 0.7 : 1;
                pos[note.id] = clamp([
                    pos[area.id][0] + Math.cos(spread) * reach * stagger,
                    pos[area.id][1] + Math.sin(spread) * reach * stagger,
                ]);

                if (note.id !== here && !(roomy && isCurrent)) {
                    hoverLabel.add(note.id);
                }
            });
        });

        const near = new Set(data.edges.filter((e) => e.includes(here)).flat());

        const lines = data.edges.map(([a, b]) => {
            if (!pos[a] || !pos[b]) {
                return '';
            }

            const [x1, y1] = pos[a];
            const [x2, y2] = pos[b];
            const hot = a === here || b === here;

            return `<path d="M${x1},${y1} Q${(x1 + x2) / 2 + 8},${(y1 + y2) / 2 - 8} ${x2},${y2}" fill="none"
                stroke="${hot ? 'var(--color-dj-blue)' : '#22335f'}" stroke-width="${hot ? 2.5 : 1.5}"/>`;
        }).join('');

        const fontSize = roomy ? 18 : 14;

        const dots = data.nodes.map((node) => {
            const [x, y] = pos[node.id] ?? [cx, cy];
            const isHere = node.id === here;
            const dim = !isHere && !near.has(node.id) && node.kind === 'note';
            const fill = isHere ? 'var(--color-dj-orange)' : node.kind === 'note' ? '#9fb0d6' : 'var(--color-dj-blue)';
            const radius = isHere ? 7 : node.kind === 'area' ? 6 : node.parent === currentArea ? 4 : 3;
            const shape = node.kind === 'pc'
                ? `<rect x="${x - 10}" y="${y - 8}" width="20" height="14" rx="2" fill="var(--color-dj-blue)" stroke="#000" stroke-width="2"/><rect x="${x - 3}" y="${y + 6}" width="6" height="4" fill="#000"/>`
                : `<circle cx="${x}" cy="${y}" r="${roomy ? radius + 2 : radius}" fill="${fill}" stroke="#000" stroke-width="1.5" opacity="${dim ? 0.55 : 1}"/>`;
            const below = y < H - 24;
            const anchor = x < W * 0.2 ? 'start' : x > W * 0.8 ? 'end' : 'middle';
            const labelX = anchor === 'start' ? x - 6 : anchor === 'end' ? x + 6 : x;
            const labelY = below ? y + fontSize + 4 : y - 10;

            return `<a href="${escapeText(node.url)}"><title>${escapeText(node.label)}</title>${shape}<text x="${labelX}" y="${labelY}"
                text-anchor="${anchor}" ${hoverLabel.has(node.id) ? 'class="is-hover-label"' : ''}
                font-family="VT323, monospace" font-size="${fontSize}" fill="${isHere ? '#f4f1ff' : '#9fb0d6'}"
                stroke="#0a1430" stroke-width="4" paint-order="stroke">${escapeText(node.label)}</text></a>`;
        }).join('');

        container.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of the whole site">${lines}${dots}</svg>`;
    },

    /**
     * `windows` holds, per area, the box of its open window on the canvas:
     * that wire stretches on past the note's spot into the window.
     */
    drawWires(svg, world, windows = {}) {
        const pc = boxOf(world.querySelector('[data-pc]'));
        const screenBottom = pc.y + pc.h * 0.78;
        const switchElement = world.querySelector('[data-switch]');
        const sw = switchElement ? boxOf(switchElement) : null;
        const parts = [];
        let tangleCount = 0;
        let lanCount = 0;

        if (sw) {
            const y = sw.y + sw.h / 2;
            parts.push(wire('switch', 'lan', `M${pc.x + pc.w},${y} H${sw.x}`, 'blue'));
        }

        world.querySelectorAll('[data-node]').forEach((element) => {
            const node = boxOf(element);
            const slug = element.dataset.node;
            const style = element.dataset.wire;
            const isLeft = node.x + node.w / 2 < pc.x + pc.w / 2;
            const endX = isLeft ? node.x + node.w : node.x;
            const endY = node.y + node.h / 2;
            const into = windows[slug] ? stretch(endX, endY, isLeft ? -1 : 1, windows[slug]) : '';

            if (style === 'lan' && sw) {
                const port = Number(element.dataset.port || lanCount + 1);
                const startY = sw.y + 12 + (port - 1) * 10;
                const turnX = sw.x + sw.w + 40 + lanCount * 22;
                parts.push(wire(slug, 'lan', `M${sw.x + sw.w},${startY} H${turnX} V${endY} H${endX}${into}`, 'blue'));
                lanCount++;
            } else if (style === 'tangle') {
                const startX = isLeft ? pc.x : pc.x + pc.w;
                const startY = pc.y + 50 + tangleCount * 120;
                const bend = tangleCount % 2 === 0 ? 1 : -1;
                parts.push(wire(slug, 'tangle', tangle(startX, startY, endX, endY, bend) + into, element.dataset.tape || 'lilac'));
                tangleCount++;
            } else if (style === 'treasure') {
                const mark = world.querySelector(`[data-treasure][data-focus="${CSS.escape(slug)}"]`);
                const end = mark ? { x: mark.offsetLeft, y: mark.offsetTop } : { x: endX, y: endY };
                const sx = pc.x + pc.w * 0.62;
                const sy = pc.y + pc.h;
                const midX = (sx + end.x) / 2;
                const midY = Math.max(sy, end.y) + 120;
                parts.push(wire(slug, 'treasure',
                    `M${sx},${sy} C${sx - 40},${sy + 160} ${midX - 120},${midY} ${midX},${midY - 40} `
                    + `S${end.x - 140},${end.y - 120} ${end.x - 60},${end.y - 10} S${end.x - 20},${end.y} ${end.x},${end.y}`,
                    'orange'));
            } else {
                parts.push(wire(slug, 'lan', `M${isLeft ? pc.x : pc.x + pc.w},${screenBottom - 40} L${endX},${endY}${into}`, 'blue'));
            }
        });

        svg.innerHTML = parts.join('');
    },
};
