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

export default {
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
