/**
 * Night Wires: draws three kinds of wire from the PC.
 *  - lan:      tidy right-angle cables plugged into the network switch's sockets
 *  - tangle:   curvy cables that loop and cross
 *  - treasure: a dashed map path to the X mark
 */

const boxOf = (element) => ({
    x: element.offsetLeft,
    y: element.offsetTop,
    w: element.offsetWidth,
    h: element.offsetHeight,
});

/**
 * The middle of a socket on the switch's front panel, in canvas pixels.
 */
const socketOf = (switchElement, sw, port) => {
    const socket = switchElement.querySelector(`[data-switch-port="${port}"]`);

    return socket ? {
        x: sw.x + switchElement.clientLeft + socket.offsetLeft + socket.offsetWidth / 2,
        y: sw.y + switchElement.clientTop + socket.offsetTop + socket.offsetHeight / 2,
    } : null;
};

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

        // The uplink leaves the PC's side and turns straight into its socket.
        const uplink = sw && socketOf(switchElement, sw, 'uplink');

        if (uplink) {
            parts.push(wire('switch', 'lan', `M${pc.x + pc.w},${pc.y + 40} H${uplink.x} V${uplink.y}`, 'blue'));
        }

        world.querySelectorAll('[data-node]').forEach((element) => {
            const node = boxOf(element);
            const slug = element.dataset.node;
            const style = element.dataset.wire;
            const isLeft = node.x + node.w / 2 < pc.x + pc.w / 2;
            const endX = isLeft ? node.x + node.w : node.x;
            const endY = node.y + node.h / 2;
            const into = windows[slug] ? stretch(endX, endY, isLeft ? -1 : 1, windows[slug]) : '';

            const socket = style === 'lan' && sw ? socketOf(switchElement, sw, element.dataset.port || lanCount + 1) : null;

            if (socket) {
                // Cables hang down out of the socket, then run over to the note.
                const laneY = Math.max(endY, sw.y + sw.h + 24);
                const turnX = endX - 40 - lanCount * 16;
                parts.push(wire(slug, 'lan', `M${socket.x},${socket.y} V${laneY} H${turnX} V${endY} H${endX}${into}`, 'blue'));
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
