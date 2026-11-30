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

const escapeText = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export default {
    /**
     * Whole-site graph: PC in the middle, areas around it, each area's notes
     * fanned out behind it. The current note is orange, its wires light up.
     */
    drawGraph(container, data) {
        const W = container.clientWidth;
        const H = container.clientHeight;

        if (!W) {
            return;
        }

        // The area being viewed sits left of the PC with its notes in a labelled
        // column at the far left; other areas fan out on the right, their notes
        // shown as small unlabelled dots so the map stays readable.
        const childrenOf = (id) => data.nodes.filter((n) => n.parent === id);
        const areas = data.nodes.filter((n) => n.kind === 'area');
        const currentArea = data.current.split('/')[0];
        const primary = areas.find((a) => a.id === currentArea) ?? areas[0];
        const others = areas.filter((a) => a !== primary);
        const hideLabel = new Set();
        const cx = W * 0.6;
        const cy = H / 2;
        const pos = { pc: [cx, cy] };
        const labelSide = {};

        pos[primary.id] = [W * 0.4, cy];
        labelSide[primary.id] = 'above';

        others.forEach((area, i) => {
            const angle = (-110 + (220 * i) / Math.max(1, others.length - 1)) * (Math.PI / 180);
            pos[area.id] = [cx + Math.cos(angle) * W * 0.26, cy + Math.sin(angle) * H * 0.36];

            childrenOf(area.id).forEach((child, j, list) => {
                const spread = angle + (1.6 / Math.max(1, list.length - 1)) * (j - (list.length - 1) / 2);
                pos[child.id] = [
                    Math.min(W - 8, pos[area.id][0] + Math.cos(spread) * 26),
                    Math.min(H - 8, Math.max(8, pos[area.id][1] + Math.sin(spread) * 26)),
                ];
                hideLabel.add(child.id);
            });
        });

        childrenOf(primary.id).forEach((child, i, list) => {
            pos[child.id] = [W * 0.07, H * (0.08 + (0.84 * i) / Math.max(1, list.length - 1))];
            labelSide[child.id] = 'right';
        });

        const here = data.current;
        const near = new Set(data.edges.filter((e) => e.includes(here)).flat());

        const lines = data.edges.map(([a, b]) => {
            if (!pos[a] || !pos[b]) {
                return '';
            }

            const [x1, y1] = pos[a];
            const [x2, y2] = pos[b];
            const hot = a === here || b === here;

            return `<path d="M${x1},${y1} Q${(x1 + x2) / 2 + 10},${(y1 + y2) / 2 - 10} ${x2},${y2}" fill="none"
                stroke="${hot ? 'var(--color-dj-blue)' : '#22335f'}" stroke-width="${hot ? 2.5 : 1.5}"/>`;
        }).join('');

        const dots = data.nodes.map((node) => {
            const [x, y] = pos[node.id] ?? [cx, cy];
            const isHere = node.id === here;
            const dim = !isHere && !near.has(node.id);
            const fill = isHere ? 'var(--color-dj-orange)' : node.kind === 'note' ? '#9fb0d6' : 'var(--color-dj-blue)';
            const shape = node.kind === 'pc'
                ? `<rect x="${x - 11}" y="${y - 9}" width="22" height="16" rx="2" fill="var(--color-dj-blue)" stroke="#000" stroke-width="2"/><rect x="${x - 3}" y="${y + 7}" width="6" height="4" fill="#000"/>`
                : `<circle cx="${x}" cy="${y}" r="${isHere ? 9 : node.kind === 'area' ? 7 : hideLabel.has(node.id) ? 3 : 5}" fill="${fill}" stroke="#000" stroke-width="1.5" opacity="${dim ? 0.55 : 1}"/>`;

            if (hideLabel.has(node.id)) {
                return `<a href="${escapeText(node.url)}" aria-label="${escapeText(node.label)}"><title>${escapeText(node.label)}</title>${shape}</a>`;
            }

            const label = {
                right: `x="${x + 10}" y="${y + 5}" text-anchor="start"`,
                above: `x="${x}" y="${y - 14}" text-anchor="middle"`,
            }[labelSide[node.id]] ?? `x="${x}" y="${y + (node.kind === 'pc' ? 25 : 20)}" text-anchor="middle"`;

            return `<a href="${escapeText(node.url)}">${shape}<text ${label}
                font-family="VT323, monospace" font-size="15" fill="${isHere ? '#f4f1ff' : '#9fb0d6'}"
                stroke="#0a1430" stroke-width="4" paint-order="stroke">${escapeText(node.label)}</text></a>`;
        }).join('');

        container.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of the whole site">${lines}${dots}</svg>`;
    },

    drawWires(svg, world) {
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

            if (style === 'lan' && sw) {
                const port = Number(element.dataset.port || lanCount + 1);
                const startY = sw.y + 12 + (port - 1) * 10;
                const turnX = sw.x + sw.w + 40 + lanCount * 22;
                parts.push(wire(slug, 'lan', `M${sw.x + sw.w},${startY} H${turnX} V${endY} H${endX}`, 'blue'));
                lanCount++;
            } else if (style === 'tangle') {
                const startX = isLeft ? pc.x : pc.x + pc.w;
                const startY = pc.y + 50 + tangleCount * 120;
                const bend = tangleCount % 2 === 0 ? 1 : -1;
                parts.push(wire(slug, 'tangle', tangle(startX, startY, endX, endY, bend), element.dataset.tape || 'lilac'));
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
                parts.push(wire(slug, 'lan', `M${isLeft ? pc.x : pc.x + pc.w},${screenBottom - 40} L${endX},${endY}`, 'blue'));
            }
        });

        svg.innerHTML = parts.join('');
    },
};
