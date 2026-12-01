/**
 * An area's window pinned to the live canvas (desktop only). It opens just
 * outside everything on the canvas, out past its note in the direction its
 * wire runs from the PC, so it never covers the PC, the wires or a note. The
 * camera centres on it, filling the screen between the header and the dock;
 * from then on it is part of the canvas: panning or zooming moves it too. It
 * can't be moved on its own. Pages inside the same area keep the spot.
 */

const DESKTOP = window.matchMedia('(min-width: 1025px)');
const MARGIN = { top: 88, right: 56, bottom: 96, left: 56 };
const CLEARANCE = 80;
const EVERYTHING = '[data-pc], [data-switch], [data-node], [data-treasure]';

const centre = (box) => ({ x: box.x + box.w / 2, y: box.y + box.h / 2 });

/**
 * Where the window's centre goes: from its note, straight out away from the
 * PC, until a window this size clears everything on the canvas.
 */
const spotFor = (canvas, area, width, height) => {
    const note = canvas.boxOf(`[data-node="${CSS.escape(area)}"]`);
    const pc = canvas.boxOf('[data-pc]');
    const all = canvas.boxOf(EVERYTHING);

    if (!note || !all) {
        return { x: 0, y: 0 };
    }

    const from = centre(note);
    const origin = pc ? centre(pc) : centre(all);
    const length = Math.hypot(from.x - origin.x, from.y - origin.y) || 1;
    const direction = { x: (from.x - origin.x) / length, y: (from.y - origin.y) / length };

    // Everything grown by half the window and a gap: the centre must end up outside it.
    const keepOut = {
        left: all.x - width / 2 - CLEARANCE,
        right: all.x + all.w + width / 2 + CLEARANCE,
        top: all.y - height / 2 - CLEARANCE,
        bottom: all.y + all.h + height / 2 + CLEARANCE,
    };

    const exits = [];

    if (direction.x !== 0) {
        exits.push(((direction.x > 0 ? keepOut.right : keepOut.left) - from.x) / direction.x);
    }

    if (direction.y !== 0) {
        exits.push(((direction.y > 0 ? keepOut.bottom : keepOut.top) - from.y) / direction.y);
    }

    const ahead = exits.filter((exit) => exit >= 0);
    const distance = ahead.length > 0 ? Math.min(...ahead) : 0;

    return { x: from.x + direction.x * distance, y: from.y + direction.y * distance };
};

/** @type {{ area: string, x: number, y: number, width: number, height: number } | null} */
let pinned = null;

/**
 * Back on the bare canvas: the next window gets pinned afresh.
 */
export function forgetPinnedWindow() {
    pinned = null;
}

export function initAreaWindow(win, canvas, signal) {
    const area = win.dataset.areaWindow;
    let stopFollowing = () => {};

    // Same transform chain as the canvas plus the window's own offset, so the
    // two move as one, even while the camera glides.
    const follow = (view, flying) => {
        win.classList.toggle('is-flying', flying);
        win.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale}) translate(${pinned.x}px, ${pinned.y}px)`;
    };

    const setUp = () => {
        stopFollowing();

        if (!DESKTOP.matches) {
            for (const property of ['transform', 'width', 'height']) {
                win.style.removeProperty(property);
            }

            return;
        }

        if (pinned?.area !== area) {
            const width = window.innerWidth - MARGIN.left - MARGIN.right;
            const height = window.innerHeight - MARGIN.top - MARGIN.bottom;
            const center = spotFor(canvas, area, width, height);

            pinned = { area, x: center.x - width / 2, y: center.y - height / 2, width, height };
            canvas.setView({ scale: 1, x: MARGIN.left - pinned.x, y: MARGIN.top - pinned.y });
        }

        win.style.width = `${pinned.width}px`;
        win.style.height = `${pinned.height}px`;
        stopFollowing = canvas.watch(follow);
        follow(canvas.view(), false);
    };

    setUp();
    DESKTOP.addEventListener('change', setUp, { signal });
    signal.addEventListener('abort', () => stopFollowing());
}
