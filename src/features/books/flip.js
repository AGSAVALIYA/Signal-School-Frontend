// How a sheet of paper lies while it is turned. All in the coordinates of a right-hand page: the spine is at x = 0, the page goes to
// x = w, and its loose corner (w, cy) is held at the point p. The paper is folded along the line in the middle between
// the corner and p; what is beyond the line lies mirrored on the other side.

const between = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

function within(p, centre, r) {
  const d = Math.hypot(p.x - centre.x, p.y - centre.y);
  return d <= r ? p : between(centre, p, r / d);
}

// Paper does not stretch: the corner stays within reach of both ends of the spine.
export function reach(p, { w, h, cy }) {
  return within(within(p, { x: 0, y: cy }, w), { x: 0, y: h - cy }, Math.hypot(w, h));
}

// The part of the page on one side of the line (Sutherland–Hodgman).
function cut(corners, side) {
  const out = [];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % corners.length];
    const [sa, sb] = [side(a), side(b)];
    if (sa >= 0) out.push(a);
    if (sa * sb < 0) out.push(between(a, b, sa / (sa - sb)));
  });
  return out;
}

// → { keep: what still lies flat, lifted: what is folded over (both as corners), m: where a point of the page goes, mid and normal:
//     the line of the fold }, or null while the page lies flat.
export function fold(at, { w, h, cy }) {
  const p = reach(at, { w, h, cy });
  const n = { x: w - p.x, y: cy - p.y };
  const l = n.x * n.x + n.y * n.y;
  if (l < 1) return null;
  const mid = { x: (w + p.x) / 2, y: (cy + p.y) / 2 };
  const side = (q) => (q.x - mid.x) * n.x + (q.y - mid.y) * n.y;
  const page = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];
  const k = (2 * (mid.x * n.x + mid.y * n.y)) / l;
  return {
    keep: cut(page, (q) => -side(q)),
    lifted: cut(page, side),
    m: [1 - (2 * n.x * n.x) / l, (-2 * n.x * n.y) / l, (-2 * n.x * n.y) / l, 1 - (2 * n.y * n.y) / l, k * n.x, k * n.y],
    mid,
    normal: n,
  };
}

const px = (x) => `${x.toFixed(2)}px`;
export const polygon = (corners, x = (v) => v) =>
  corners.length > 2 ? `polygon(${corners.map((q) => `${px(x(q.x))} ${px(q.y)}`).join(',')})` : 'polygon(0 0, 0 0, 0 0)';
const matrix = (...m) => `matrix(${m.map((x) => x.toFixed(5)).join(',')})`;
const strip = (mid, n) => `translate(${px(mid.x)},${px(mid.y)}) rotate(${Math.atan2(n.y, n.x).toFixed(5)}rad)`;

// The styles for a fold. `kind`:
//   'right'  the right page of an open book turns; the flap is the next page (its back)
//   'left'   the left page turns to the right, the mirror image of it
//   'single' one page at a time; the flap is the back of the same sheet
// Positions of the front are its own (0 = its left edge), those of the flap and the shadow start at the spine.
export function styles(f, { w, kind }) {
  const [a, b, c, d, e, g] = f.m;
  const { mid, normal: n } = f;
  if (kind === 'left')
    return {
      front: polygon(f.keep, (x) => w - x),
      flap: matrix(-a, b, -c, d, -e, g),
      flapClip: polygon(f.lifted),
      flapShade: strip(mid, n),
      cast: strip({ x: w - mid.x, y: mid.y }, { x: -n.x, y: n.y }),
    };
  const back = kind === 'right';
  return {
    front: polygon(f.keep),
    flap: back ? matrix(-a, -b, c, d, a * w + e, b * w + g) : matrix(a, b, c, d, e, g),
    flapClip: polygon(f.lifted, back ? (x) => w - x : undefined),
    flapShade: back ? strip({ x: w - mid.x, y: mid.y }, { x: -n.x, y: n.y }) : strip(mid, n),
    cast: strip(mid, n),
  };
}

// ---- Which pages lie open ----

// An open book has its cover alone on the right: (–|1) (2|3) (4|5) …; `n` may be either page of the pair.
export const pair = (n) => (n % 2 ? [n - 1, n] : [n, n + 1]);
export const clampPage = (n, count) => Math.min(count, Math.max(1, Math.round(n) || 1));

// The page to go to, or null at either end.
export function step(n, dir, count, two) {
  const to = two ? pair(n)[0] + 2 * dir : n + dir;
  if (two) return to < 0 || to > count ? null : Math.max(1, to);
  return to < 1 || to > count ? null : to;
}

// What each sheet does during a turn: { still: [[page, 'left' | 'right']], front, back, kind }. In a jump over many pages the sheet has the
// page to go to on its other side.
export function turnOf(n, to, two) {
  if (!two) return to > n ? { kind: 'single', front: n, still: [[to, 'right']] } : { kind: 'single', reverse: true, front: to, still: [[n, 'right']] };
  const [l, r] = pair(n);
  const [tl, tr] = pair(to);
  if (to > n)
    return {
      kind: 'right',
      front: r,
      back: tl,
      still: [
        [l, 'left'],
        [tr, 'right'],
      ],
    };
  return {
    kind: 'left',
    front: l,
    back: tr,
    still: [
      [tl, 'left'],
      [r, 'right'],
    ],
  };
}
