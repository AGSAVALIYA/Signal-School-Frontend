import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { styled } from '@mui/material/styles';
import { still } from '../../shared/motion/motion';
import { SPRING } from '../../shared/motion/springs';
import { fold, pair, step, styles, turnOf } from './flip';
import Sheet from './Sheet';

const PAPER = '#fffdf8';
const Stage = styled('div')({
  position: 'absolute',
  inset: 0,
  overflow: 'hidden',
  isolation: 'isolate', // a page that turns never covers the hint
  touchAction: 'none', // the fingers belong to the book
  userSelect: 'none',
  WebkitUserSelect: 'none',
  cursor: 'grab',
  '&:active': { cursor: 'grabbing' },
  '& .zoom': { position: 'absolute', inset: 0, transformOrigin: '0 0' },
  // The point (0, 0) of the book is the upper end of its spine.
  '& .book': { position: 'absolute', width: 0, height: 0 },
  '& .half': { position: 'absolute', top: 0, boxShadow: '0 2px 6px rgba(0,0,0,.35), 0 12px 36px rgba(0,0,0,.4)', borderRadius: 3 },
  '& .page': { position: 'absolute', top: 0, overflow: 'hidden', backgroundColor: PAPER, transformOrigin: '0 0' },
  '& .page canvas': { display: 'block', width: '100%', height: '100%', objectFit: 'fill', pointerEvents: 'none' },
  // The paper sinks a little towards the spine.
  '& .right::after, & .left::after, & .back-right::after, & .back-left::after': { content: '""', position: 'absolute', inset: 0, pointerEvents: 'none' },
  '& .right::after, & .back-left::after': { background: 'linear-gradient(90deg, rgba(0,0,0,.22), rgba(0,0,0,.05) 5%, transparent 13%)' },
  '& .left::after, & .back-right::after': { background: 'linear-gradient(270deg, rgba(0,0,0,.22), rgba(0,0,0,.05) 5%, transparent 13%)' },
  // The back of a single sheet: its print shines through a little.
  '& .reverse canvas': { opacity: 0.1 },
  '& .shade, & .cast': { position: 'absolute', left: 0, top: 0, width: 0, height: 0, pointerEvents: 'none' },
  '& .shade::after, & .cast::after': { content: '""', position: 'absolute', left: 0, top: '-250vmax', height: '500vmax' },
  '& .shade::after': {
    width: 'var(--deep)',
    background: 'linear-gradient(90deg, rgba(0,0,0,.28), rgba(255,255,255,.35) 22%, rgba(0,0,0,.08) 55%, transparent)',
  },
  '& .cast::after': { width: 'var(--deep)', background: 'linear-gradient(90deg, rgba(0,0,0,.42), transparent)' },
  '& .under': { position: 'absolute', top: 0, overflow: 'hidden', pointerEvents: 'none' },
});

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const MOST_ZOOM = 5;
const EDGE = 0.22; // this part of the screen at either side turns the page

// The book on the table. `n`: the open page; `two`: two pages beside each other; w, h: the size of one page.
//   ref: { turn(dir), go(page), zoomTo(z) }
export default function FlipBook({ ref, book, n, two, w, h, size, onPage, onMiddle, onZoom }) {
  const stage = useRef(null);
  const zoomer = useRef(null);
  const els = useRef({});
  const [turn, setTurn] = useState(null); // { ...turnOf(), to }
  const [zoomed, setZoomed] = useState(false);
  const now = useRef({}); // what moves: { p, aim, cy, raf, fingers, view }
  const live = useRef({}); // the newest values for handlers that live longer than a render
  useLayoutEffect(() => {
    live.current = { n, two, w, h, turn, count: book.pageCount, onPage, onMiddle, onZoom };
  });

  // ---- Turning ----

  const paint = useCallback((p) => {
    const { turn: tn, w: W, h: H } = live.current;
    const { front, flap, shade, cast } = els.current;
    if (!tn || !front || !flap) return;
    const f = fold(p, { w: W, h: H, cy: now.current.cy });
    const s = f && styles(f, { w: W, kind: tn.kind });
    front.style.clipPath = s ? s.front : 'none';
    flap.style.visibility = s ? 'visible' : 'hidden';
    cast.style.visibility = flap.style.visibility;
    if (!s) return;
    flap.style.transform = s.flap;
    flap.style.clipPath = s.flapClip;
    shade.style.transform = s.flapShade;
    cast.style.transform = s.cast;
  }, []);

  const finish = useCallback((done) => {
    const { turn: tn, onPage: tell } = live.current;
    cancelAnimationFrame(now.current.raf);
    now.current.p = null;
    setTurn(null);
    if (done && tn) tell(tn.to);
  }, []);

  // From where the corner is to one of the two sides. `lift`: how far it rises on its way, when nobody holds it.
  const settle = useCallback(
    (over, lift = 0) => {
      const { w: W, turn: tn } = live.current;
      const { cy } = now.current;
      const from = now.current.p ?? { x: tn?.reverse ? -W : W, y: cy };
      const x = over ? -W : W;
      const done = tn?.reverse ? !over : over;
      const ms = 180 + 420 * (Math.abs(from.x - x) / (2 * W));
      now.current.done = done;
      let start;
      const frame = (time) => {
        start ??= time;
        const t = Math.min(1, (time - start) / ms);
        const k = ease(t);
        now.current.p = { x: from.x + (x - from.x) * k, y: from.y + (cy - from.y) * k + (cy ? -1 : 1) * lift * Math.sin(Math.PI * k) };
        paint(now.current.p);
        if (t < 1) now.current.raf = requestAnimationFrame(frame);
        else finish(done);
      };
      cancelAnimationFrame(now.current.raf);
      now.current.raf = requestAnimationFrame(frame);
    },
    [paint, finish],
  );

  const begin = useCallback((to, cy) => {
    const { n: at, two: pairs, turn: busy, h: H } = live.current;
    if (to === null || to === at || busy) return false;
    now.current.cy = cy === 'top' ? 0 : H;
    now.current.p = null;
    const next = { ...turnOf(at, to, pairs), to };
    live.current.turn = next;
    setTurn(next);
    return true;
  }, []);

  const go = useCallback(
    (to, cy) => {
      const { n: at, two: pairs, w: W } = live.current;
      if (to === null || to === at || (pairs && pair(to)[0] === pair(at)[0])) return;
      if (live.current.turn) finish(now.current.done); // tapped again before the page lay flat
      if (still() || live.current.turn) return live.current.onPage(to);
      if (begin(to, cy)) requestAnimationFrame(() => settle(!live.current.turn?.reverse, W * 0.16));
    },
    [begin, settle, finish],
  );
  const turnBy = useCallback(
    (dir, cy) => {
      const { n: at, turn: busy, count, two: pairs } = live.current;
      go(step(busy && now.current.done ? busy.to : at, dir, count, pairs), cy);
    },
    [go],
  );

  // The first picture of a turn, before the screen is painted.
  useLayoutEffect(() => {
    els.current = Object.fromEntries([...stage.current.querySelectorAll('[data-part]')].map((el) => [el.dataset.part, el]));
    const { front } = els.current;
    if (!turn) return;
    paint(now.current.p ?? { x: turn.reverse ? -w : w, y: now.current.cy });
    return () => front && (front.style.clipPath = 'none');
  }, [turn, paint, w]);
  useEffect(() => () => cancelAnimationFrame(now.current.raf), []);

  // ---- Zoom ----

  const look = useCallback((view, glide) => {
    const box = stage.current.getBoundingClientRect();
    const z = Math.min(MOST_ZOOM, Math.max(1, view.z));
    const keep = (v, side) => Math.min(0, Math.max(side * (1 - z), v));
    const next = { z, x: keep(view.x, box.width), y: keep(view.y, box.height) };
    now.current.view = next;
    zoomer.current.style.transition = glide && !still() ? `transform ${SPRING.normal.split(' ')[0]} cubic-bezier(0.2, 0, 0, 1)` : 'none';
    zoomer.current.style.transform = z === 1 ? 'none' : `translate(${next.x}px, ${next.y}px) scale(${z})`;
    setZoomed(z > 1);
    live.current.onZoom?.(z);
  }, []);
  // Around a point of the stage, which stays where it is.
  const zoomAt = useCallback(
    (z, at, glide) => {
      const v = now.current.view ?? { z: 1, x: 0, y: 0 };
      look({ z, x: at.x - ((at.x - v.x) * z) / v.z, y: at.y - ((at.y - v.y) * z) / v.z }, glide);
    },
    [look],
  );
  // Another size of the screen: the book lies there as a whole again.
  useEffect(() => {
    const later = requestAnimationFrame(() => look({ z: 1, x: 0, y: 0 }));
    return () => cancelAnimationFrame(later);
  }, [look, w, h, two]);

  useImperativeHandle(
    ref,
    () => ({
      turn: (dir) => turnBy(dir),
      go: (to) => go(to),
      zoomTo: (z) => zoomAt(z, { x: stage.current.clientWidth / 2, y: stage.current.clientHeight / 3 }, true),
    }),
    [turnBy, go, zoomAt],
  );

  // ---- Fingers and mouse ----

  useEffect(() => {
    const el = stage.current;
    const fingers = new Map();
    let g = null; // what the fingers are doing
    let tap = null; // the last tap, to see a double one
    const place = (e) => {
      const box = el.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    const zoom = () => now.current.view?.z ?? 1;
    // The held corner for a finger at q, in the coordinates of flip.js.
    const corner = (q) => {
      const { w: W, turn: tn } = live.current;
      const { cy } = now.current;
      const spine = els.current.book.getBoundingClientRect().left - el.getBoundingClientRect().left;
      const x = tn.kind === 'left' ? spine - q.x : q.x - spine;
      const px = tn.reverse ? 2 * x - W : x;
      const bow = Math.min(W - px, W + px) * 0.12;
      return { x: Math.min(W, Math.max(-W, px)), y: cy + (cy ? -1 : 1) * bow + (q.y - g.start.y) * 0.5 };
    };
    // The page runs after the finger, so that it does not jump when it is taken in the middle.
    const follow = () => {
      if (g?.kind !== 'turn') return;
      const { w: W, turn: tn } = live.current;
      const p = now.current.p ?? { x: tn.reverse ? -W : W, y: now.current.cy };
      const aim = corner(g.at);
      now.current.p = { x: p.x + (aim.x - p.x) * 0.38, y: p.y + (aim.y - p.y) * 0.38 };
      paint(now.current.p);
      now.current.raf = requestAnimationFrame(follow);
    };
    const pinchOf = () => {
      const [a, b] = [...fingers.values()];
      return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
    const down = (e) => {
      if (e.button) return;
      const q = place(e);
      fingers.set(e.pointerId, q);
      el.setPointerCapture?.(e.pointerId);
      if (fingers.size === 2) {
        if (g?.kind === 'turn') settle(Boolean(live.current.turn?.reverse));
        g = { kind: 'pinch', from: pinchOf(), view: now.current.view };
      } else if (fingers.size === 1) g = { kind: 'tap', start: q, at: q, last: q, time: e.timeStamp, view: now.current.view, speed: 0 };
    };
    const move = (e) => {
      if (!fingers.has(e.pointerId) || !g) return;
      const q = place(e);
      fingers.set(e.pointerId, q);
      if (g.kind === 'pinch' && fingers.size === 2) {
        const p = pinchOf();
        const z = Math.min(MOST_ZOOM, Math.max(1, (g.view.z * p.d) / g.from.d));
        look({ z, x: p.x - ((g.from.x - g.view.x) * z) / g.view.z, y: p.y - ((g.from.y - g.view.y) * z) / g.view.z });
        return;
      }
      const [dx, dy] = [q.x - g.start.x, q.y - g.start.y];
      if (g.kind === 'tap' && Math.hypot(dx, dy) > 8) {
        if (zoom() > 1) g.kind = 'pan';
        else if (Math.abs(dx) > Math.abs(dy) && !still()) {
          const { n: at, count, two: pairs, h: H } = live.current;
          const top = q.y < el.clientHeight / 2 && H > 0;
          if (live.current.turn) finish(now.current.done);
          else if (begin(step(at, dx < 0 ? 1 : -1, count, pairs), top ? 'top' : 'bottom')) {
            g.kind = 'turn';
            g.dir = dx < 0 ? 1 : -1;
            cancelAnimationFrame(now.current.raf);
            now.current.raf = requestAnimationFrame(follow);
          } else g.kind = 'nothing';
        } else g.kind = still() ? 'swipe' : 'nothing';
      }
      if (g.kind === 'pan') look({ ...g.view, x: g.view.x + dx, y: g.view.y + dy });
      const dt = e.timeStamp - (g.seen ?? g.time);
      if (dt > 0) g.speed = 0.6 * ((q.x - g.at.x) / dt) + 0.4 * g.speed;
      g.seen = e.timeStamp;
      g.at = q;
    };
    const up = (e) => {
      if (!fingers.delete(e.pointerId) || !g) return;
      const { kind } = g;
      if (kind === 'turn') {
        const { w: W, turn: tn } = live.current;
        const p = now.current.p ?? { x: tn.reverse ? -W : W };
        const way = (tn.reverse ? W + p.x : W - p.x) / (2 * W); // how much of the turn is done
        const flung = e.timeStamp - (g.seen ?? 0) < 90 && Math.abs(g.speed) > 0.35;
        const done = e.type !== 'pointercancel' && (flung ? Math.sign(g.speed) !== Math.sign(g.dir) : way > 0.32);
        g = null;
        return settle(tn.reverse ? !done : done);
      }
      if (kind === 'swipe' && Math.abs(g.at.x - g.start.x) > 40) turnBy(g.at.x < g.start.x ? 1 : -1);
      if (kind === 'tap' && e.type === 'pointerup' && e.timeStamp - g.time < 500) {
        const q = g.start;
        const twice = tap && e.timeStamp - tap.time < 300 && Math.hypot(q.x - tap.x, q.y - tap.y) < 40;
        const side = q.x < el.clientWidth * EDGE ? -1 : q.x > el.clientWidth * (1 - EDGE) ? 1 : 0;
        clearTimeout(tap?.wait);
        tap = null;
        if (side && zoom() === 1) turnBy(side, q.y < el.clientHeight / 3 ? 'top' : 'bottom');
        else if (twice) zoomAt(zoom() > 1 ? 1 : 2.4, q, true);
        else tap = { ...q, time: e.timeStamp, wait: setTimeout(() => live.current.onMiddle?.(), 300) };
      }
      // One finger left after two: it goes on moving the page.
      const [rest] = fingers.values();
      g = rest ? { kind: zoom() > 1 ? 'pan' : 'nothing', start: rest, at: rest, time: e.timeStamp, view: now.current.view, speed: 0 } : null;
    };
    const wheel = (e) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) return zoomAt(zoom() * Math.exp(-e.deltaY / 200), place(e));
      const v = now.current.view;
      if (v.z > 1) look({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY });
    };
    const on = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up };
    for (const [k, f] of Object.entries(on)) el.addEventListener(k, f);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      clearTimeout(tap?.wait);
      for (const [k, f] of Object.entries(on)) el.removeEventListener(k, f);
      el.removeEventListener('wheel', wheel);
    };
  }, [begin, finish, look, paint, settle, turnBy, zoomAt]);

  // ---- What lies where ----

  // Every page keeps its own element (and picture) while it changes its place.
  const [l, r] = two ? pair(n) : [0, n];
  const there = (p) => p >= 1 && p <= book.pageCount;
  const lying = turn
    ? [...turn.still.map(([p, side]) => ({ p, side, z: 1 })), { p: turn.front, side: turn.kind === 'left' ? 'left' : 'right', z: 3, front: true }]
    : [
        { p: l, side: 'left', z: 1 },
        { p: r, side: 'right', z: 1 },
      ];
  if (turn?.back) lying.push({ p: turn.back, side: turn.kind === 'right' ? 'back-right' : 'back-left', z: 4, flap: true });
  const pages = lying.filter((x) => there(x.p));
  const has = (side) => pages.some((x) => x.side === side && !x.front);
  // A closed book lies in the middle, an open one with its spine there.
  const shift = two ? (turn ? (there(pair(turn.to)[0]) ? (there(pair(turn.to)[1]) ? 0 : w / 2) : -w / 2) : there(l) ? (there(r) ? 0 : w / 2) : -w / 2) : -w / 2;
  const detail = zoomed ? 'l' : size;
  const deep = Math.max(24, w * 0.16);
  return (
    <Stage ref={stage} data-testid="book-stage" style={{ '--deep': `${deep}px` }}>
      <div className="zoom" ref={zoomer}>
        <div
          className="book"
          data-part="book"
          style={{
            left: `calc(50% + ${shift}px)`,
            top: `calc(50% - ${h / 2}px)`,
            transition: still() ? 'none' : `left ${turn ? 480 : 200}ms cubic-bezier(0.4, 0, 0.2, 1)`,
          }}
        >
          {has('left') && <div className="half" style={{ left: -w, width: w, height: h }} />}
          {has('right') && <div className="half" style={{ left: 0, width: w, height: h }} />}
          {pages.map((x) => (
            <div
              key={x.p}
              data-part={x.front ? 'front' : x.flap ? 'flap' : undefined}
              className={`page ${x.side}`}
              data-page={x.p}
              style={{
                left: x.side === 'left' ? -w : 0,
                width: w,
                height: h,
                zIndex: x.z,
                ...(!x.flap && { transform: 'none', visibility: 'visible' }),
                ...(!x.flap && !x.front && { clipPath: 'none' }),
              }}
            >
              <Sheet book={book} n={x.p} size={detail} />
              {x.flap && <div className="shade" data-part="shade" />}
            </div>
          ))}
          {/* The last page has nothing printed on its back; one page at a time shows the back of the same sheet. */}
          {turn && !there(turn.back) && (
            <div className="page reverse" data-part="flap" style={{ left: 0, width: w, height: h, zIndex: 4 }}>
              {turn.kind === 'single' && <Sheet book={book} n={turn.front} size={size} decorative />}
              <div className="shade" data-part="shade" />
            </div>
          )}
          {turn && (
            <div className="under" style={{ left: turn.kind === 'left' ? -w : 0, width: w, height: h, zIndex: 2 }}>
              <div className="cast" data-part="cast" />
            </div>
          )}
        </div>
      </div>
    </Stage>
  );
}
