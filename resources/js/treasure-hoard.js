/**
 * Awesome links on the home canvas (Night Wires). The chest lies tipped over
 * on the X, one treasure per category fell out beside it, and each
 * treasure's trail sweeps across the homepage past its links (stops).
 *
 * Click a trail line and a ship sails along it to the next stop past the
 * spot you clicked, the camera riding along. Clicking a treasure sails to
 * its first stop; clicking a stop sails to it. The sign shows the stop's link.
 *
 * The layout is planned in the browser from where the PC, switch and notes
 * really are, seeded, so it is the same on every visit.
 */

const STEP = 24;
const PAD = 18;
const STOP_SCALE = 0.85;
const STOP_SCALE_NARROW = 0.7;
const NARROW_WIDTH = 1024;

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

const wrapAngle = (a) => {
    while (a > Math.PI) {
        a -= Math.PI * 2;
    }

    while (a < -Math.PI) {
        a += Math.PI * 2;
    }

    return a;
};

const box = (x1, y1, x2, y2) => ({ x1, y1, x2, y2 });

const inBox = (x, y, b, pad) => x > b.x1 - pad && x < b.x2 + pad && y > b.y1 - pad && y < b.y2 + pad;

/**
 * One go at the whole layout. `firsts` lists trails to walk before the others
 * (ones that came out badly last time).
 *
 * @param {{ chest: {x: number, y: number}, items: Array<{x1: number, y1: number, x2: number, y2: number}>, bounds: {x1: number, y1: number, x2: number, y2: number},
 *           cats: Array<{id: string, tagWidth: number, pin: ?{x: number, y: number}, stops: Array<{flagWidth: number, pin: ?{x: number, y: number}}>}> }} input
 *
 * A `pin` is a spot set by hand on /edit/links: that treasure or stop sits exactly there and its
 * trail is walked through it. Everything else is placed around the pins.
 */
function planOnce(input, firsts) {
    const { chest, bounds: B } = input;
    const cx = chest.x;
    const cy = chest.y;
    const boxes = [];
    const lines = [];
    const cats = [];
    const stops = [];
    const marks = [];
    const trails = [];
    const coins = [];

    const addBox = (b) => boxes.push(b);
    const boxHitsLines = (b, skip) => lines.some((p) => p.skip !== skip && inBox(p.x, p.y, b, PAD));
    const boxHitsBoxes = (b, gap = 8) => boxes.some((o) => b.x1 < o.x2 + gap && b.x2 > o.x1 - gap && b.y1 < o.y2 + gap && b.y2 > o.y1 - gap);

    input.items.forEach(addBox);

    // The chest lies tipped over on the X.
    addBox(box(cx - 95, cy - 70, cx + 95, cy + 70));

    // The treasures fell out in a tight heap beside the chest, in no order, each tilted.
    const spill = seeded('spill');
    const tagSides = (x, y, tw) => [
        ['left', box(x - 52 - tw, y - 26, x - 52, y + 26)],
        ['right', box(x + 52, y - 26, x + 52 + tw, y + 26)],
        ['below', box(x - tw / 2, y + 48, x + tw / 2, y + 100)],
    ];
    const pinTreasure = (c) => {
        const { x, y } = c.pin;
        const sides = tagSides(x, y, c.tagWidth);
        const side = sides.find(([, b]) => !boxHitsBoxes(b, 12)) ?? sides[0];

        return { x, y, tagSide: side[0], tag: side[1], icon: box(x - 40, y - 40, x + 40, y + 40) };
    };
    const spillTreasure = (c) => {
        const tw = c.tagWidth;
        let placed = null;

        for (let r = 120; r < 900 && !placed; r += 6) {
            for (let t = 0; t < 6 && !placed; t++) {
                const a = ((-80 + spill() * 190) * Math.PI) / 180;
                const x = Math.round(cx + Math.cos(a) * r * 1.2);
                const y = Math.round(cy + Math.sin(a) * r);
                const icon = box(x - 40, y - 40, x + 40, y + 40);

                if (boxHitsBoxes(icon, 46)) {
                    continue;
                }

                const sides = tagSides(x, y, tw);

                if (spill() < 0.5) {
                    sides.push(sides.shift());
                }

                const side = sides.find(([, b]) => !boxHitsBoxes(b, 46));

                if (side) {
                    placed = { x, y, tagSide: side[0], tag: side[1], icon };
                }
            }
        }

        // Nowhere free nearby: sit it past the heap anyway.
        return placed ?? { x: cx + 300, y: cy + 300, tagSide: 'right', tag: box(cx + 352, cy + 274, cx + 352 + tw, cy + 326), icon: box(cx + 260, cy + 260, cx + 340, cy + 340) };
    };
    const settle = (placed) => {
        addBox(placed.icon);
        addBox(placed.tag);
        placed.tilt = Math.round((spill() - 0.5) * 40);

        return placed;
    };

    // Pinned treasures and stops first, so everything placed for you keeps clear of them.
    const spots = [];
    input.cats.forEach((c, n) => {
        if (c.pin) {
            spots[n] = settle(pinTreasure(c));
        }
    });
    input.cats.forEach((c) => {
        c.stops.forEach((st) => {
            if (st.pin) {
                addBox({ ...box(st.pin.x - 26, st.pin.y - 26, st.pin.x + 26, st.pin.y + 26), own: c.id, pinned: true });
            }
        });
    });
    input.cats.forEach((c, n) => {
        if (!c.pin) {
            spots[n] = settle(spillTreasure(c));
        }
    });

    const heap = spots.reduce((m, s) => ({ x: m.x + s.x / spots.length, y: m.y + s.y / spots.length }), { x: 0, y: 0 });
    const rank = (n) => {
        const f = firsts.indexOf(input.cats[n].id);

        return f >= 0 ? f - 100000 : 0;
    };

    input.cats
        .map((c, n) => n)
        .sort((p, q) => rank(p) - rank(q) || p - q)
        .forEach((n) => {
            const c = input.cats[n];
            const sp = spots[n];
            const rand = seeded(c.id);

            cats[n] = { id: c.id, x: sp.x, y: sp.y, tilt: sp.tilt, tagSide: sp.tagSide };

            // Leave the heap: a seeded heading roughly away from the heap's middle and the chest.
            const away = Math.atan2(sp.y - (heap.y + cy) / 2, sp.x - (heap.x + cx) / 2);
            const edge = (a, r) => r / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
            const hitsAny = (x, y) => boxes.some((b) => inBox(x, y, b, PAD));
            let exitA = away;
            let start = null;

            for (let e = 0; e < 24 && !start; e++) {
                exitA = away + (rand() - 0.5) * (e < 12 ? 1.6 : 4);
                const er = edge(exitA, 40 + PAD + 6);
                const ex = sp.x + Math.cos(exitA) * er;
                const ey = sp.y + Math.sin(exitA) * er;

                if (!hitsAny(ex, ey) && !hitsAny(ex + Math.cos(exitA) * STEP, ey + Math.sin(exitA) * STEP)) {
                    start = [ex, ey];
                }
            }

            start ??= [sp.x + Math.cos(exitA) * 70, sp.y + Math.sin(exitA) * 70];
            const origin = [Math.round(sp.x + Math.cos(exitA) * edge(exitA, 42)), Math.round(sp.y + Math.sin(exitA) * edge(exitA, 42))];

            // Each trail drifts toward its own seeded spot on the homepage, so together they
            // wind round the whole page and cross each other on the way.
            const goal = [B.x1 + 150 + rand() * (B.x2 - B.x1 - 300), B.y1 + 150 + rand() * (B.y2 - B.y1 - 300)];
            const pts = [start];
            const along = [0];
            const placedStops = [];
            let legFrom = 0;
            let legGap = 400;
            let h = exitA;
            let k = (rand() - 0.5) * 0.08;
            let exempt = null;
            let floor = 1;
            let jam = 0;

            const push = (p) => {
                const q = pts[pts.length - 1];
                pts.push(p);
                along.push(along[along.length - 1] + Math.hypot(p[0] - q[0], p[1] - q[1]));
            };
            const pop = () => {
                pts.pop();
                along.pop();
            };
            const walkerHits = (x, y, strict) => {
                if (x < B.x1 || x > B.x2 || y < B.y1 || y > B.y2) {
                    return true;
                }

                return boxes.some((b) => (strict || b !== exempt) && !(b.pinned && b.own === c.id) && inBox(x, y, b, PAD));
            };
            const clearOfOwn = (b, near) => {
                const here = along[along.length - 1];

                return pts.every((p, i) => here - along[i] < near || !inBox(p[0], p[1], b, PAD));
            };
            const fits = (b, near) => !boxHitsLines(b, c.id) && !boxHitsBoxes(b) && clearOfOwn(b, near) && b.x1 > B.x1 && b.x2 < B.x2 && b.y1 > B.y1 && b.y2 < B.y2;

            // The next stop's coordinate: somewhere ahead-ish, anywhere on the homepage.
            const aim = (from, gapMin, gapSpread) => {
                let pick = null;

                for (let tryAim = 0; tryAim < 12; tryAim++) {
                    const gap = gapMin + rand() * gapSpread;
                    const toGoal = Math.atan2(goal[1] - from[1], goal[0] - from[0]);
                    const dir = (Math.hypot(goal[0] - from[0], goal[1] - from[1]) > 300 ? toGoal : h) + (rand() - 0.5) * (1.8 + tryAim * 0.4);
                    pick = [clamp(from[0] + Math.cos(dir) * gap, B.x1 + 120, B.x2 - 120), clamp(from[1] + Math.sin(dir) * gap, B.y1 + 120, B.y2 - 120)];

                    if (!walkerHits(pick[0], pick[1], true) && !boxHitsBoxes(box(pick[0] - 60, pick[1] - 60, pick[0] + 60, pick[1] + 60))) {
                        break;
                    }
                }

                return pick;
            };
            const clearAhead = (x, y, hh, look) => {
                for (let a = 1; a <= look; a++) {
                    if (walkerHits(x + Math.cos(hh) * STEP * a, y + Math.sin(hh) * STEP * a)) {
                        return false;
                    }
                }

                return true;
            };
            const tryStep = (want) => {
                const order = [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, 3.1];
                const last = pts[pts.length - 1];

                for (let look = 5; look >= 1; look -= 4) {
                    for (const turn of order) {
                        const hh = want + turn;

                        if (clearAhead(last[0], last[1], hh, look)) {
                            return [hh, last[0] + Math.cos(hh) * STEP, last[1] + Math.sin(hh) * STEP];
                        }
                    }
                }

                return null;
            };
            const tryLoop = () => {
                const last = pts[pts.length - 1];
                const side = rand() < 0.5 ? -1 : 1;
                const r = 40 + rand() * 30;
                const ring = [];
                const ox = last[0] - Math.sin(h) * r * side;
                const oy = last[1] + Math.cos(h) * r * side;
                const st = Math.atan2(last[1] - oy, last[0] - ox);

                for (let s = 1; s <= 18; s++) {
                    const ang = st + (side * s * Math.PI * 2) / 18;
                    const px = ox + Math.cos(ang) * r;
                    const py = oy + Math.sin(ang) * r;

                    if (walkerHits(px, py, true)) {
                        return false;
                    }

                    ring.push([px, py]);
                }

                ring.forEach(push);

                return true;
            };
            // force: put it here whatever is in the way. 'pin': the coin stays here (set by hand),
            // but its flag still looks for a free side before giving up and taking the first.
            const placeStop = (stop, k2, force = false) => {
                const p = pts[pts.length - 1];
                const w = stop.flagWidth;
                const coin = box(p[0] - 26, p[1] - 26, p[0] + 26, p[1] + 26);

                if (!force && !fits(coin, 80)) {
                    return false;
                }

                const sides = {
                    right: box(p[0] + 28, p[1] - 20, p[0] + 28 + w, p[1] + 20),
                    left: box(p[0] - 28 - w, p[1] - 20, p[0] - 28, p[1] + 20),
                    up: box(p[0] - w / 2, p[1] - 70, p[0] + w / 2, p[1] - 30),
                    down: box(p[0] - w / 2, p[1] + 30, p[0] + w / 2, p[1] + 70),
                };
                // The flag goes beside the trail, not across where it's heading.
                const across = Math.abs(Math.cos(h)) > Math.abs(Math.sin(h));
                const flip = rand() < 0.5;
                const order = across ? (flip ? ['up', 'down', 'left', 'right'] : ['down', 'up', 'right', 'left']) : flip ? ['left', 'right', 'up', 'down'] : ['right', 'left', 'down', 'up'];

                for (const side of order) {
                    const f = sides[side];

                    if (force === 'pin' && !fits(f, 12)) {
                        continue;
                    }

                    if (!force) {
                        if (!fits(f, 45)) {
                            continue;
                        }

                        // Only drop it if the trail can still get away afterwards.
                        boxes.push(f);
                        const prev = exempt;
                        let way = false;
                        exempt = coin;

                        for (let hh = 0; hh < Math.PI * 2 && !way; hh += 0.3) {
                            way = clearAhead(p[0], p[1], hh, 7);
                        }

                        boxes.pop();
                        exempt = prev;

                        if (!way) {
                            continue;
                        }
                    }

                    addBox(coin);
                    addBox(f);
                    exempt = coin;
                    floor = pts.length;
                    placedStops.push({ i: pts.length - 1, d: along[along.length - 1] });
                    stops.push({ cat: c.id, k: k2, i: pts.length - 1, x: Math.round(p[0]), y: Math.round(p[1]), side });

                    return true;
                }

                return false;
            };
            const placePinned = (stop, k2) => placeStop(stop, k2, 'pin') || placeStop(stop, k2, true);
            const walk = (target, steps) => {
                const last = pts[pts.length - 1];

                if (rand() < 0.05 && Math.hypot(target[0] - last[0], target[1] - last[1]) > 220 && pts.length - floor > 6 && tryLoop()) {
                    return;
                }

                for (let s = 0; s < steps; s++) {
                    const l2 = pts[pts.length - 1];
                    const desired = Math.atan2(target[1] - l2[1], target[0] - l2[0]);
                    const dist = Math.hypot(target[0] - l2[0], target[1] - l2[1]);
                    // Sweep: the bend drifts slowly and the target pulls gently, so trails make long
                    // arcs. The pull grows near the stop and the longer a leg drags on.
                    const late = clamp((along[along.length - 1] - legFrom) / legGap - 1.2, 0, 1);
                    const pull = 0.05 + late * 0.35 + (dist < 160 ? 0.25 : 0);
                    k = clamp(k + (rand() - 0.5) * 0.03, -0.085, 0.085) * (1 - late);
                    h = h + k + wrapAngle(desired - h) * pull;
                    const step = tryStep(h);

                    if (!step) {
                        jam++;

                        for (let b = 0; b < 6 + Math.floor(jam) * 4 && pts.length > floor + 1; b++) {
                            pop();
                        }

                        h += (Math.PI / 2) * (rand() < 0.5 ? -1 : 1);
                        k = -k;

                        return;
                    }

                    h = step[0];
                    jam = Math.max(0, jam - 0.25);
                    push([step[1], step[2]]);
                }
            };

            // A pinned stop is the next leg's target itself; the trail walks there and, if it
            // can't find its way in time, goes the last bit straight.
            const pinOf = (n) => c.stops[n]?.pin ?? null;
            const straightTo = (pin) => {
                const last = pts[pts.length - 1];
                const steps = Math.ceil(Math.hypot(pin.x - last[0], pin.y - last[1]) / STEP);

                for (let s = 1; s <= steps; s++) {
                    push([last[0] + ((pin.x - last[0]) * s) / steps, last[1] + ((pin.y - last[1]) * s) / steps]);
                }
            };
            const nextTarget = (from, n, gapMin, gapSpread) => (pinOf(n) ? [pinOf(n).x, pinOf(n).y] : aim(from, gapMin, gapSpread));

            let target = nextTarget(pts[0], 0, 160, 380);
            let placedCount = 0;
            let misses = 0;
            legGap = Math.hypot(target[0] - pts[0][0], target[1] - pts[0][1]);

            for (let guard = 0; placedCount < c.stops.length && guard < 3000; guard++) {
                const last = pts[pts.length - 1];
                const near = Math.hypot(target[0] - last[0], target[1] - last[1]);
                const late = along[along.length - 1] - legFrom > legGap * 3 + 400;
                const pin = pinOf(placedCount);

                if (pin) {
                    if (near < STEP * 1.5 || late) {
                        straightTo(pin);
                        placePinned(c.stops[placedCount], placedCount);
                        placedCount++;
                        target = nextTarget(pts[pts.length - 1], placedCount, 260, 460);
                        legFrom = along[along.length - 1];
                        legGap = Math.max(80, Math.hypot(target[0] - pin.x, target[1] - pin.y));
                    } else {
                        walk(target, near < 260 ? 1 : 3 + Math.floor(rand() * 5));
                    }

                    continue;
                }

                // Close to the stop's coordinate, drop the coin at the first clear spot; at it (or
                // after a long leg) with no room, wander on further and try again.
                if ((near < 200 || late) && pts.length - floor > 3 && placeStop(c.stops[placedCount], placedCount)) {
                    placedCount++;
                    misses = 0;
                    target = nextTarget(last, placedCount, 260, 460);
                    legFrom = along[along.length - 1];
                    legGap = Math.max(80, Math.hypot(target[0] - last[0], target[1] - last[1]));
                    continue;
                }

                if (near < 50 || late) {
                    misses++;
                    target = aim(last, 80 + Math.min(misses, 10) * 40, 120);
                    legFrom = along[along.length - 1];
                    legGap = Math.max(80, Math.hypot(target[0] - last[0], target[1] - last[1]));
                    continue;
                }

                walk(target, near < 260 ? 1 : 3 + Math.floor(rand() * 5));
            }

            const missing = c.stops.length - placedCount;

            // A stop that found no room still gets a spot: at the end of the trail.
            while (placedCount < c.stops.length) {
                if (pinOf(placedCount)) {
                    straightTo(pinOf(placedCount));
                    placePinned(c.stops[placedCount], placedCount);
                    placedCount++;
                    continue;
                }

                const endD = along[along.length - 1];
                target = aim(pts[pts.length - 1], 200, 0);

                for (let guard = 0; along[along.length - 1] - endD < 120 && guard < 30; guard++) {
                    walk(target, 2);
                }

                placeStop(c.stops[placedCount], placedCount, true);
                placedCount++;
            }

            // A little tail past the last stop.
            const endD = along[along.length - 1];
            target = aim(pts[pts.length - 1], 400, 0);

            for (let guard = 0; along[along.length - 1] - endD < 180 && guard < 60; guard++) {
                walk(target, 2);
            }

            // Landmarks (rock, palm, flag) beside long gaps between stops.
            placedStops.forEach((sp2, kk) => {
                const prev = placedStops[kk - 1];

                if (!prev || sp2.d - prev.d < 460) {
                    return;
                }

                const midD = (sp2.d + prev.d) / 2;
                let mi = 0;

                while (mi < pts.length - 2 && along[mi + 1] < midD) {
                    mi++;
                }

                const p = pts[mi];
                const q = pts[mi + 1];
                const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
                const kind = ['rock', 'palm', 'flag'][Math.floor(rand() * 3)];
                let side = rand() < 0.5 ? -1 : 1;

                for (let flip = 0; flip < 2; flip++, side = -side) {
                    const mx = p[0] - ((q[1] - p[1]) / len) * 75 * side;
                    const my = p[1] + ((q[0] - p[0]) / len) * 75 * side;
                    const mb = box(mx - 30, my - 30, mx + 30, my + 30);

                    if (!boxHitsLines(mb, c.id) && !boxHitsBoxes(mb) && clearOfOwn(mb, -1)) {
                        marks.push({ cat: c.id, x: Math.round(mx), y: Math.round(my), kind });
                        addBox(mb);
                        break;
                    }
                }
            });

            pts.forEach((p) => lines.push({ x: p[0], y: p[1], skip: c.id }));
            trails.push({
                id: c.id,
                missing,
                pts: [origin, ...pts].map((p) => [Math.round(p[0]), Math.round(p[1])]),
            });
        });

    // Loose coins last, round the chest and among the treasures, in gaps no trail uses.
    for (let tries = 0; coins.length < 16 && tries < 600 && spots.length; tries++) {
        const near = spots[Math.floor(spill() * spots.length)];
        const round = tries % 3 === 0 ? { x: cx, y: cy } : near;
        const ca = spill() * Math.PI * 2;
        const cr = 60 + spill() * 90;
        const kx = Math.round(round.x + Math.cos(ca) * cr * 1.2);
        const ky = Math.round(round.y + Math.sin(ca) * cr);
        const kb = box(kx - 13, ky - 13, kx + 13, ky + 13);
        const tilt = Math.round(spill() * 60 - 30);

        if (!boxHitsBoxes(kb) && !boxHitsLines(kb, null)) {
            addBox(kb);
            coins.push({ x: kx, y: ky, tilt });
        }
    }

    // Stops were pushed with the trail's index before the origin point went on the front.
    stops.forEach((s) => (s.i += 1));

    return { cats, stops, trails, coins, marks };
}

/**
 * Plan the whole hoard. A trail that can't fit its stops, or wanders far too
 * long to find room for them, is walked earlier on the next try.
 */
export function planHoard(input) {
    const budget = (t) => 1400 + input.cats.find((c) => c.id === t.id).stops.length * 900;
    let firsts = [];
    let best = null;

    for (let attempt = 0; attempt < 8; attempt++) {
        const layout = planOnce(input, firsts);
        const bad = layout.trails.filter((t) => t.missing > 0 || t.pts.length * STEP > budget(t)).map((t) => t.id);
        layout.score = layout.trails.reduce((sum, t) => sum + t.missing * 1e6 + Math.max(0, t.pts.length * STEP - budget(t)), 0);

        if (!best || layout.score < best.score) {
            best = layout;
        }

        if (!bad.length) {
            break;
        }

        firsts = [...bad, ...firsts.filter((id) => !bad.includes(id))];
    }

    return best;
}

const pathOf = (pts) => `M${pts.map((p) => `${p[0]} ${p[1]}`).join('L')}`;

const MARKS = {
    rock: '<path d="M8 48Q6 30 22 24Q30 12 42 22Q56 28 52 48Z" fill="#3b4a72" stroke="#000" stroke-width="3"/><path d="M24 30Q30 26 36 30" fill="none" stroke="#6f80aa" stroke-width="3" stroke-linecap="round"/>',
    palm: '<path d="M30 56Q28 38 32 20" fill="none" stroke="#000" stroke-width="7" stroke-linecap="round"/><path d="M30 56Q28 38 32 20" fill="none" stroke="#8a5a2b" stroke-width="4" stroke-linecap="round"/><path d="M32 20Q20 8 6 16Q20 14 32 20Q26 4 38 2Q34 12 32 20Q46 8 56 16Q42 14 32 20Q46 20 50 34Q40 24 32 20Z" fill="#1f5a46" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/>',
    flag: '<path d="M20 56V8" stroke="#000" stroke-width="4" stroke-linecap="round"/><path d="M22 10H48L42 19L48 28H22Z" fill="#ff7a1a" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="20" cy="56" rx="12" ry="3" fill="#060d22"/>',
};

const COIN = '<ellipse cx="13" cy="13" rx="11" ry="9" fill="#ffd25a" stroke="#000" stroke-width="2.5"/><path d="M9 11Q13 8 17 11" fill="none" stroke="#b8860b" stroke-width="2" stroke-linecap="round"/>';

export function initTreasureHoard(root, canvas, viewport) {
    const world = viewport.querySelector('[data-world]');
    const svg = root.querySelector('[data-trails]');
    const ship = root.querySelector('[data-ship]');
    const sign = viewport.querySelector('[data-sign]');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const chest = { x: Number(root.dataset.chestX), y: Number(root.dataset.chestY) };
    const treasures = [...root.querySelectorAll('[data-loot]')];
    const stopsOf = (id) => [...root.querySelectorAll(`[data-stop][data-trail="${CSS.escape(id)}"]`)];

    let layout = null;
    let picked = null;
    let here = null;
    let voyage = null;
    let followCamera = true;

    // Pins set by hand on /edit/links (saved in links/_placement.json).
    const editing = root.hasAttribute('data-editing');
    const pinFrom = (element) => (element.dataset.pinX === undefined ? null : { x: Number(element.dataset.pinX), y: Number(element.dataset.pinY) });
    const pins = {
        treasures: Object.fromEntries(treasures.filter(pinFrom).map((loot) => [loot.dataset.loot, pinFrom(loot)])),
        stops: Object.fromEntries([...root.querySelectorAll('[data-stop]')].filter(pinFrom).map((stop) => [stop.dataset.link, pinFrom(stop)])),
    };

    const boxOf = (element) => ({
        x1: element.offsetLeft,
        y1: element.offsetTop,
        x2: element.offsetLeft + element.offsetWidth,
        y2: element.offsetTop + element.offsetHeight,
    });

    const plan = () => {
        const items = [...world.querySelectorAll('[data-pc], [data-switch], [data-node]')].map(boxOf);
        const all = items.concat([box(chest.x - 40, chest.y - 40, chest.x + 40, chest.y + 40)]);
        const bounds = box(
            Math.min(...all.map((b) => b.x1)) - 750,
            Math.min(...all.map((b) => b.y1)) - 650,
            Math.max(...all.map((b) => b.x2)) + 1000,
            Math.max(...all.map((b) => b.y2)) + 800,
        );

        return planHoard({
            chest,
            items,
            bounds,
            cats: treasures.map((loot) => ({
                id: loot.dataset.loot,
                tagWidth: loot.querySelector('.nw-loot__tag').offsetWidth,
                pin: pins.treasures[loot.dataset.loot] ?? null,
                stops: stopsOf(loot.dataset.loot).map((stop) => ({
                    flagWidth: stop.querySelector('.nw-stop__flag').offsetWidth,
                    pin: pins.stops[stop.dataset.link] ?? null,
                })),
            })),
        });
    };

    const trailOf = (id) => layout.trails.find((t) => t.id === id);
    const stopSpot = (id, k) => layout.stops.find((s) => s.cat === id && s.k === k);

    const draw = () => {
        const colorOf = (id) => treasures.find((t) => t.dataset.loot === id).style.getPropertyValue('--loot');

        svg.innerHTML = [
            ...layout.coins.map((k) => `<g transform="translate(${k.x - 13} ${k.y - 13}) rotate(${k.tilt} 13 13)">${COIN}</g>`),
            ...layout.marks.map((m) => `<g class="nw-trails__mark" data-mark-for="${m.cat}" transform="translate(${m.x - 30} ${m.y - 30})">${MARKS[m.kind]}</g>`),
            ...layout.trails.map((t) => `<g class="nw-trail" data-trail-line="${t.id}" style="--loot: ${colorOf(t.id)}"><path class="nw-trail__line" d="${pathOf(t.pts)}"/><path class="nw-trail__hit" d="${pathOf(t.pts)}"/></g>`),
            '<path class="nw-trails__wake" data-wake d=""/>',
        ].join('');

        layout.cats.forEach((spot, n) => {
            const loot = treasures[n];
            loot.style.left = `${spot.x}px`;
            loot.style.top = `${spot.y}px`;
            loot.style.setProperty('--tilt', `${spot.tilt}deg`);
            loot.classList.toggle('is-tag-right', spot.tagSide === 'right');
            loot.classList.toggle('is-tag-below', spot.tagSide === 'below');
            loot.classList.toggle('is-pinned', Boolean(pins.treasures[loot.dataset.loot]));
        });

        layout.stops.forEach((spot) => {
            const stop = stopsOf(spot.cat)[spot.k];
            stop.style.left = `${spot.x}px`;
            stop.style.top = `${spot.y}px`;
            stop.classList.remove('is-flag-left', 'is-flag-right', 'is-flag-up', 'is-flag-down');
            stop.classList.add(`is-flag-${spot.side}`);
            stop.classList.toggle('is-pinned', Boolean(pins.stops[stop.dataset.link]));
        });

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
        picked = id;
        root.classList.toggle('has-pick', id !== null);
        treasures.forEach((loot) => {
            const on = loot.dataset.loot === id;
            loot.classList.toggle('is-picked', on);
            loot.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        root.querySelectorAll('[data-stop]').forEach((stop) => stop.classList.toggle('is-picked', stop.dataset.trail === id));
        svg.querySelectorAll('[data-trail-line]').forEach((g) => g.classList.toggle('is-picked', g.dataset.trailLine === id));
        svg.querySelectorAll('[data-mark-for]').forEach((g) => g.classList.toggle('is-picked', g.dataset.markFor === id));

        if (id) {
            ship.style.setProperty('--loot', treasures.find((t) => t.dataset.loot === id).style.getPropertyValue('--loot'));
        }
    };

    const showSign = (id, k) => {
        const stops = stopsOf(id);
        const stop = stops[k];
        const loot = treasures.find((t) => t.dataset.loot === id);

        root.querySelectorAll('[data-stop].is-here').forEach((s) => s.classList.remove('is-here'));
        stop.classList.add('is-here');

        if (!sign) {
            return;
        }

        sign.style.setProperty('--loot', loot.style.getPropertyValue('--loot'));
        sign.querySelector('[data-sign-where]').textContent = `${loot.dataset.name} · stop ${k + 1} of ${stops.length}`;
        sign.querySelector('[data-sign-title]').textContent = stop.querySelector('.nw-stop__flag').textContent;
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
     * Sail trail `id` from point index `fromI` to stop `toK`, along the trail itself.
     */
    const sail = (id, toK) => {
        const trail = trailOf(id);
        const target = stopSpot(id, toK);

        if (!trail || !target) {
            return;
        }

        const fromI = here && here.id === id ? stopSpot(id, here.k).i : 0;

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

        const seg = fromI <= target.i ? trail.pts.slice(fromI, target.i + 1) : trail.pts.slice(target.i, fromI + 1).reverse();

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
     * Clicking a trail line: sail to the next stop past the clicked spot.
     */
    const sailFromClick = (id, event) => {
        const trail = trailOf(id);
        const view = canvas.view();
        const rect = viewport.getBoundingClientRect();
        const x = (event.clientX - rect.left - view.x) / view.scale;
        const y = (event.clientY - rect.top - view.y) / view.scale;
        let nearest = 0;

        trail.pts.forEach((p, i) => {
            if (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(trail.pts[nearest][0] - x, trail.pts[nearest][1] - y)) {
                nearest = i;
            }
        });

        const stops = layout.stops.filter((s) => s.cat === id).sort((a, b) => a.k - b.k);
        let next = stops.find((s) => s.i > nearest) ?? stops[stops.length - 1];

        // Already moored there: carry on to the one after.
        if (here && here.id === id && here.k === next.k && next.k < stops.length - 1) {
            next = stops[next.k + 1];
        }

        sail(id, next.k);
    };

    /**
     * From the legend on the Awesome links note: fly to a treasure, show its trail, and
     * moor the ship at the trail's start, ready to sail.
     */
    const goTo = (id) => {
        const spot = layout.cats.find((c) => c.id === id);
        const trail = trailOf(id);

        if (!spot || !trail) {
            return;
        }

        closeSign();
        pick(id);
        placeShip(trail.pts[0][0], trail.pts[0][1], trail.pts[Math.min(3, trail.pts.length - 1)][0] < trail.pts[0][0]);
        canvas.setView(cameraOn(spot.x, spot.y, stopScale()), true);
    };

    /**
     * /edit/links: drag a treasure or a coin to pin it, arrow keys nudge the picked one,
     * then save. Every change re-plans the trails through the pins.
     */
    const startEditing = () => {
        const placer = document.querySelector('[data-placer]');
        const status = placer.querySelector('[data-placer-status]');
        const pickedText = placer.querySelector('[data-placer-picked]');
        const saveButton = placer.querySelector('[data-placer-save]');
        const unpinButton = placer.querySelector('[data-placer-unpin]');
        const items = [...root.querySelectorAll('[data-loot], [data-stop]')];
        let selected = null;
        let dirty = false;

        const keyOf = (item) => (item.matches('[data-loot]') ? ['treasures', item.dataset.loot] : ['stops', item.dataset.link]);
        const nameOf = (item) => (item.matches('[data-loot]') ? `${item.dataset.name} treasure` : item.querySelector('.nw-stop__flag').textContent);
        // An item's style left/top is its centre point on the canvas (what a pin stores).
        const spotOf = (item) => ({ x: parseFloat(item.style.left), y: parseFloat(item.style.top) });
        const isPinned = (item) => {
            const [group, slug] = keyOf(item);

            return Boolean(pins[group][slug]);
        };

        const describe = () => {
            unpinButton.disabled = !selected || !isPinned(selected);
            pickedText.textContent = selected ? `Picked: ${nameOf(selected)}${isPinned(selected) ? ' (pinned)' : ''}` : 'Pick a treasure or a coin.';
            saveButton.disabled = !dirty;
            status.textContent = dirty ? 'Unsaved changes' : status.textContent;
        };

        const replan = () => {
            layout = plan();
            draw();
            dirty = true;
            describe();
        };

        const select = (item) => {
            items.forEach((other) => other.classList.toggle('is-selected', other === item));
            selected = item;
            describe();
        };

        const pin = (item, x, y) => {
            const [group, slug] = keyOf(item);
            pins[group][slug] = { x: Math.round(x), y: Math.round(y) };
            replan();
        };

        items.forEach((item) => {
            let drag = null;

            item.addEventListener('pointerdown', (event) => {
                if (event.button !== 0) {
                    return;
                }

                // Dragging an item moves it, not the canvas.
                event.stopPropagation();
                item.setPointerCapture(event.pointerId);
                select(item);
                drag = { x: event.clientX, y: event.clientY, left: spotOf(item).x, top: spotOf(item).y, moved: false };
            });

            item.addEventListener('pointermove', (event) => {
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
                item.classList.add('is-dragging');
                item.style.left = `${drag.left + dx}px`;
                item.style.top = `${drag.top + dy}px`;
            });

            const drop = () => {
                if (drag?.moved) {
                    item.classList.remove('is-dragging');
                    pin(item, spotOf(item).x, spotOf(item).y);
                }

                drag = null;
            };

            item.addEventListener('pointerup', drop);
            item.addEventListener('pointercancel', drop);
            item.addEventListener('focus', () => select(item));

            item.addEventListener('keydown', (event) => {
                const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

                if (!moves[event.key]) {
                    return;
                }

                // The canvas would pan on arrow keys; here they nudge the picked item.
                event.preventDefault();
                event.stopPropagation();
                const step = event.shiftKey ? 40 : 8;
                pin(item, spotOf(item).x + moves[event.key][0] * step, spotOf(item).y + moves[event.key][1] * step);
            });
        });

        unpinButton.addEventListener('click', () => {
            const [group, slug] = keyOf(selected);
            delete pins[group][slug];
            replan();
        });

        placer.querySelector('[data-placer-unpin-all]').addEventListener('click', () => {
            pins.treasures = {};
            pins.stops = {};
            replan();
        });

        saveButton.addEventListener('click', async () => {
            saveButton.disabled = true;
            status.textContent = 'Saving…';

            try {
                const response = await fetch(placer.dataset.saveUrl, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': placer.dataset.csrf },
                    body: JSON.stringify(pins),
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
        layout = plan();
        draw();

        if (editing) {
            startEditing();

            return;
        }

        treasures.forEach((loot) => loot.addEventListener('click', () => sail(loot.dataset.loot, 0)));

        root.querySelectorAll('[data-stop]').forEach((stop) => {
            stop.addEventListener('click', () => sail(stop.dataset.trail, stopsOf(stop.dataset.trail).indexOf(stop)));
        });

        viewport.addEventListener('click', (event) => {
            const legendItem = event.target.closest('[data-hoard-goto]');

            if (legendItem) {
                goTo(legendItem.dataset.hoardGoto);
            }
        });

        svg.addEventListener('click', (event) => {
            const line = event.target.closest('[data-trail-line]');

            if (line) {
                sailFromClick(line.dataset.trailLine, event);
            }
        });

        // Tabbing to a treasure or stop brings it into view.
        root.addEventListener('focusin', (event) => {
            const spot = event.target.closest('[data-loot], [data-stop]');

            if (spot && spot.matches(':focus-visible') && !voyage) {
                canvas.setView(cameraOn(parseFloat(spot.style.left), parseFloat(spot.style.top), Math.max(canvas.view().scale, 0.6)), true);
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

    // Plan once the fonts are in, so tag and flag widths are their real size.
    (document.fonts?.ready ?? Promise.resolve()).then(start);
}
