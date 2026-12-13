/**
 * Area windows pinned to the live canvas (desktop only). A window opens just
 * outside everything on the canvas, out past its note in the direction its
 * wire runs from the PC, and clear of any window already open, so it never
 * covers the PC, the wires, a note or another window. The camera centres on
 * it, filling the screen between the header and the dock; from then on it is
 * part of the canvas: panning or zooming moves it too. It can't be moved on
 * its own, but "maximize" lifts it off the canvas to fill the whole screen
 * until it is restored. Pages inside the same area keep the spot.
 */

const DESKTOP = window.matchMedia('(min-width: 1025px)');
// A strip of canvas stays visible around the window, to grab and move the desktop.
const MARGIN = { top: 24, right: 32, bottom: 64, left: 32 };
const CLEARANCE = 80;
const NUDGE = 120;
const EVERYTHING = '[data-pc], [data-switch], [data-node], [data-treasure]';

/** @type {Map<string, { x: number, y: number, width: number, height: number }>} */
const pinned = new Map();

const centre = (box) => ({ x: box.x + box.w / 2, y: box.y + box.h / 2 });

const overlaps = (a, b) => a.x < b.x + b.width + CLEARANCE
    && b.x < a.x + a.width + CLEARANCE
    && a.y < b.y + b.height + CLEARANCE
    && b.y < a.y + a.height + CLEARANCE;

/**
 * Where the window goes: from its note, straight out away from the PC, until
 * a window this size clears everything on the canvas and every open window.
 */
const spotFor = (canvas, area, width, height) => {
    const note = canvas.boxOf(`[data-node="${CSS.escape(area)}"]`);
    const pc = canvas.boxOf('[data-pc]');
    const all = canvas.boxOf(EVERYTHING);

    if (!note || !all) {
        return { x: -width / 2, y: -height / 2, width, height };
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
    let distance = ahead.length > 0 ? Math.min(...ahead) : 0;

    const spotAt = (along) => ({
        x: from.x + direction.x * along - width / 2,
        y: from.y + direction.y * along - height / 2,
        width,
        height,
    });

    // Keep going the same way until no open window is in the way.
    let spot = spotAt(distance);

    for (let tries = 0; tries < 80 && [...pinned.values()].some((other) => overlaps(spot, other)); tries++) {
        distance += NUDGE;
        spot = spotAt(distance);
    }

    return spot;
};

/**
 * Boxes of the open windows on the canvas, per area, for the wires to reach.
 * Phones and tablets show the window full screen, off the canvas: none there.
 *
 * @return {Record<string, { x: number, y: number, w: number, h: number }>}
 */
export function pinnedWindows() {
    if (!DESKTOP.matches) {
        return {};
    }

    return Object.fromEntries([...pinned].map(([area, spot]) => [area, { x: spot.x, y: spot.y, w: spot.width, h: spot.height }]));
}

const viewOn = (spot) => ({ scale: 1, x: MARGIN.left - spot.x, y: MARGIN.top - spot.y });

/**
 * Fly the camera back to an open window, so it fills the screen again.
 * False when there is nothing to fly to (closed, or a phone-size screen).
 */
export function focusWindow(canvas, area) {
    const spot = pinned.get(area);

    if (!DESKTOP.matches || !spot) {
        return false;
    }

    canvas.setView(viewOn(spot), true);

    return true;
}

/**
 * The window of this area closed: the next one gets a fresh spot.
 */
export function forgetPinnedWindow(area) {
    pinned.delete(area);
}

export function initAreaWindow(win, canvas, signal) {
    const area = win.dataset.areaWindow;
    let stopFollowing = () => {};
    const maximize = win.querySelector('[data-window-maximize]');

    const setMaximized = (on) => {
        win.classList.toggle('is-maximized', on);

        if (maximize) {
            maximize.setAttribute('aria-pressed', String(on));
            maximize.querySelector('[data-window-maximize-label]').textContent = on ? 'restore' : 'maximize';
        }
    };

    // Same transform chain as the canvas plus the window's own offset, so the
    // two move as one, even while the camera glides.
    const follow = (view, flying) => {
        const spot = pinned.get(area);

        if (!spot) {
            return;
        }

        win.classList.toggle('is-flying', flying);
        win.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale}) translate(${spot.x}px, ${spot.y}px)`;
    };

    const setUp = () => {
        stopFollowing();

        if (!DESKTOP.matches) {
            setMaximized(false);

            for (const property of ['transform', 'width', 'height']) {
                win.style.removeProperty(property);
            }

            return;
        }

        let spot = pinned.get(area);

        if (!spot) {
            spot = spotFor(
                canvas,
                area,
                window.innerWidth - MARGIN.left - MARGIN.right,
                window.innerHeight - MARGIN.top - MARGIN.bottom,
            );
            pinned.set(area, spot);
            canvas.setView(viewOn(spot));
        }

        win.style.width = `${spot.width}px`;
        win.style.height = `${spot.height}px`;
        stopFollowing = canvas.watch(follow);
        follow(canvas.view(), false);
    };

    setUp();
    DESKTOP.addEventListener('change', setUp, { signal });
    win.querySelectorAll('[data-window-focus]').forEach((button) => {
        button.addEventListener('click', () => focusWindow(canvas, area), { signal });
    });
    maximize?.addEventListener('click', () => setMaximized(!win.classList.contains('is-maximized')), { signal });
    signal.addEventListener('abort', () => stopFollowing());
}
