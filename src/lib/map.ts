import type { Plan } from "@/data/plans";
import { TOWNS } from "@/data/towns";

/** Boxes covered by the two pictures (see scripts/bake-map.mjs). */
const BASE = { w: 71.6, e: 84, s: 5.7, n: 18.6 };
const STRIP = { w: 75.4, e: 78.2, s: 7.7, n: 12.9 };
/** A degree of longitude is a little shorter than one of latitude here. */
const KX = Math.cos((12.3 * Math.PI) / 180);
const X = (lon: number) => lon * KX;
const Y = (lat: number) => -lat;
/** Middle of the whole route, and the degrees of latitude that fit it, on wide and tall screens. */
const ALL = { x: X(77.35), wide: { y: Y(12.5), span: 11.6 }, tall: { y: Y(12.1), span: 18 } };
const SEA = "#11475a";
/** Where the way out and the way home part, in every plan. You pass it, but do not stop. */
export const JUNCTION = { name: "Bengaluru", native: "ಬೆಂಗಳೂರು", lang: "kn", lon: 77.58, lat: 13.015 };
/** car.webp holds the car seen from 48 directions, clockwise from facing east. */
const CAR = { size: 192, across: 8, turns: 48 };

export type Frame = { s: number; km: number; alt: number; toNext: number; next: number };
export type MapHandle = { setTarget(s: number): void; resize(): void; setActive(on: boolean): void; dispose(): void };

export function readout({ legs }: Plan, s: number): Frame {
  const last = legs.length;
  const i = Math.min(last - 1, Math.floor(s));
  const f = Math.min(1, s - i);
  const pts = legs[i].pts;
  const next = f < 0.002 ? i : i + 1;
  return {
    s,
    km: legs.slice(0, i).reduce((a, l) => a + l.km, 0) + legs[i].km * f,
    alt: pts[Math.min(pts.length - 1, Math.round(f * (pts.length - 1)))][2],
    toNext: f < 0.002 ? 0 : legs[i].km * (1 - f),
    next,
  };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

/** Distance from a point to a stretch of road. */
function toLine(x: number, y: number, a: [number, number], b: [number, number]) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y);
}

// Shared by every plan, so switching does not load them again
let pictures: Promise<ImageBitmap[]> | null = null;
function loadPictures() {
  pictures ??= Promise.all(
    ["base", "strip", "car"].map(async (name) => {
      const res = await fetch(`/map/${name}.webp`);
      if (!res.ok) throw new Error(`${name}: ${res.status}`);
      return createImageBitmap(await res.blob());
    }),
  ).catch((e) => {
    pictures = null;
    throw e;
  });
  return pictures;
}

/** A flat map that follows the car. It draws only while something is moving. */
export async function createMap(
  canvas: HTMLCanvasElement,
  plan: Plan,
  pins: HTMLElement[],
  junctionPin: HTMLElement,
  opts: { reduced: boolean; onFrame(f: Frame): void; onReady(): void },
  signal: AbortSignal,
): Promise<MapHandle> {
  const STOPS = plan.stops, LAST = STOPS.length - 1;
  const [base, strip, car] = await loadPictures();
  signal.throwIfAborted();
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("No 2D canvas");

  // The whole route in map units, and where each stop sits in it
  const pts: [number, number][] = [], stopAt = [0];
  plan.legs.forEach((leg) => {
    leg.pts.forEach((p, i) => {
      if (i || !pts.length) pts.push([X(p[0]), Y(p[1])]);
    });
    stopAt.push(pts.length - 1);
  });
  const junction: [number, number] = [X(JUNCTION.lon), Y(JUNCTION.lat)];
  // Towns within about 7 km of this plan's road, leaving out the ones that are stops
  const towns = TOWNS.filter(([name]) => !STOPS.some((s) => s.name === name))
    .map(([name, lon, lat, size]) => ({ name, x: X(lon), y: Y(lat), size }))
    .filter((t) => pts.some(([x, y], i) => i > 0 && toLine(t.x, t.y, pts[i - 1], [x, y]) < 0.065))
    .sort((a, b) => a.size - b.size);
  const font = getComputedStyle(canvas).fontFamily;
  const route = new Path2D();
  pts.forEach(([x, y]) => route.lineTo(x, y));
  const along = (f: number) => {
    const i = Math.max(0, Math.min(pts.length - 1.001, f)), k = Math.floor(i);
    return [lerp(pts[k][0], pts[k + 1][0], i - k), lerp(pts[k][1], pts[k + 1][1], i - k)];
  };

  let W = 1, H = 1, ratio = 1, target = 0, s = 0, raf = 0, active = true, prev = 0, first = true, turn = 0;

  function wake() {
    if (raf || !active) return;
    prev = 0;
    raf = requestAnimationFrame(draw);
  }

  function draw(now: number) {
    raf = 0;
    const dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0.016;
    prev = now;
    if (opts.reduced) s = Math.round(target);
    else s += (target - s) * (first ? 1 : 1 - Math.exp(-dt * 4.5));
    if (Math.abs(target - s) < 0.0004) s = target;

    const i = Math.min(LAST - 1, Math.floor(s)), f = s - i, tall = W / H < 0.8, all = tall ? ALL.tall : ALL.wide;
    const fi = lerp(stopAt[i], stopAt[i + 1], f), [cx, cy] = along(fi);

    // 0 = follow the car, 1 = see the whole route
    const over = Math.max(1 - ease(Math.min(1, s / 0.4)), ease(Math.max(0, (s - (LAST - 0.4)) / 0.4)));
    let span = lerp(STOPS[i].span, STOPS[i + 1].span, ease(f)) + Math.sin(Math.PI * f) * Math.min(1.2, plan.legs[i].km * 0.0025);
    span = lerp(span, all.span, over);
    const k = H / span; // pixels per degree
    const x0 = W / 2 + (tall ? 0 : Math.min(270, W * 0.2)) - lerp(cx, ALL.x, over) * k;
    const y0 = H / 2 - (tall ? H * lerp(0.26, 0.155, over) : 0) - lerp(cy, all.y, over) * k;

    const c = ctx!;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.fillStyle = SEA;
    c.fillRect(0, 0, W, H);
    c.setTransform(k * ratio, 0, 0, k * ratio, x0 * ratio, y0 * ratio);
    for (const [img, b] of [[base, BASE], [strip, STRIP]] as const) c.drawImage(img, X(b.w), Y(b.n), X(b.e) - X(b.w), b.n - b.s);
    const line = (path: Path2D, colour: string, px: number) => {
      c.strokeStyle = colour;
      c.lineWidth = px / k;
      c.stroke(path);
    };
    c.lineJoin = c.lineCap = "round";
    const px = lerp(6, 4.5, over);
    line(route, "rgb(23 32 29 / 0.55)", px + 3);
    line(route, "#ffffff", px);
    const done = new Path2D();
    for (let j = 0; j <= Math.floor(fi); j++) done.lineTo(pts[j][0], pts[j][1]);
    done.lineTo(cx, cy);
    line(done, "#ffc21a", px);
    c.beginPath();
    c.arc(junction[0], junction[1], (px * 1.15) / k, 0, Math.PI * 2);
    c.fillStyle = "#17201d";
    c.fill();
    c.strokeStyle = "#ffffff";
    c.lineWidth = 2.5 / k;
    c.stroke();

    // Turn the short way round, and settle gently
    const [ax, ay] = along(fi - 1.5), [bx, by] = along(fi + 1.5);
    const gap = Math.atan2(Math.sin(Math.atan2(by - ay, bx - ax) - turn), Math.cos(Math.atan2(by - ay, bx - ax) - turn));
    const settle = first || opts.reduced || Math.abs(gap) < 0.02;
    turn += settle ? gap : gap * (1 - Math.exp(-dt * 9));
    first = false;
    const n = ((Math.round((turn / (Math.PI * 2)) * CAR.turns) % CAR.turns) + CAR.turns) % CAR.turns;
    const size = lerp(tall ? 104 : 124, 72, over);
    const carX = cx * k + x0, carY = cy * k + y0;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.drawImage(car, (n % CAR.across) * CAR.size, Math.floor(n / CAR.across) * CAR.size, CAR.size, CAR.size, carX - size / 2, carY - size / 2, size, size);

    // Place labels, nearest first, hiding any that would collide
    const near = Math.round(s), boxes: number[][] = [];
    const order = pins.map((_, j) => j).sort((a, b) => (over > 0.5 ? STOPS[b].rank - STOPS[a].rank : Math.abs(a - near) - Math.abs(b - near)));
    // The junction comes straight after the most important stop
    order.splice(1, 0, -1);
    for (const j of order) {
      const el = j < 0 ? junctionPin : pins[j], [sx, sy] = j < 0 ? junction : pts[stopAt[j]];
      // Sit above the car while it is at the stop, and drop back down as it leaves
      const away = Math.hypot(sx * k + x0 - carX, sy * k + y0 - carY) / size;
      const x = sx * k + x0, y = sy * k + y0 - lerp(size * 0.36, 5, Math.max(0, Math.min(1, away * 2 - 0.6)));
      const w = el.offsetWidth, h = el.offsetHeight + 12;
      const box = [x - w / 2 - 4, y - h - 4, x + w / 2 + 4, y];
      const show = box[0] > 0 && box[2] < W && y > 110 && y < H - 90 &&
        !boxes.some((o) => box[0] < o[2] && box[2] > o[0] && box[1] < o[3] && box[3] > o[1]);
      if (show) boxes.push(box);
      el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
      el.dataset.show = show ? "1" : "";
      el.dataset.near = j === near && over < 0.5 ? "1" : "";
    }
    // Town names take whatever room the stop labels and the car leave
    boxes.push([carX - size * 0.4, carY - size * 0.4, carX + size * 0.4, carY + size * 0.4]);
    const type = tall ? 12 : 14;
    c.font = `600 ${type}px ${font}`;
    c.textBaseline = "middle";
    c.lineJoin = "round";
    for (const t of towns) {
      if (t.size > (span > 8 ? 1 : span > 4.5 ? 2 : 3)) continue;
      const x = t.x * k + x0, y = t.y * k + y0;
      if (x < 0 || x > W || y < 70 || y > H - 90) continue;
      const w = c.measureText(t.name).width;
      for (const left of [x + 9, x - 9 - w]) {
        const box = [left - 4, y - type * 0.75, left + w + 4, y + type * 0.75];
        if (left < 6 || box[2] > W - 6 || boxes.some((o) => box[0] < o[2] && box[2] > o[0] && box[1] < o[3] && box[3] > o[1])) continue;
        boxes.push(box, [x - 5, y - 5, x + 5, y + 5]);
        c.beginPath();
        c.arc(x, y, 4, 0, Math.PI * 2);
        c.fillStyle = "#ffffff";
        c.strokeStyle = "#17201d";
        c.lineWidth = 2;
        c.fill();
        c.stroke();
        c.lineWidth = 4;
        c.strokeStyle = "rgb(23 32 29 / 0.8)";
        c.strokeText(t.name, left, y + 1);
        c.fillText(t.name, left, y + 1);
        break;
      }
    }

    canvas.parentElement!.dataset.over = over > 0.5 ? "1" : "";
    opts.onFrame(readout(plan, s));
    if ((s !== target && !opts.reduced) || !settle) wakeNext();
  }
  const wakeNext = () => {
    if (active && !raf) raf = requestAnimationFrame(draw);
  };

  const handle: MapHandle = {
    setTarget(t) {
      const to = Math.max(0, Math.min(LAST, t));
      if (to === target) return;
      target = to;
      wake();
    },
    resize() {
      W = canvas.clientWidth || 1;
      H = canvas.clientHeight || 1;
      ratio = Math.min(devicePixelRatio, W < 700 ? 2 : 1.5);
      const w = Math.round(W * ratio), h = Math.round(H * ratio);
      if (canvas.width === w && canvas.height === h) return;
      canvas.width = w; // this clears the picture
      canvas.height = h;
      wake();
    },
    setActive(on) {
      active = on;
      if (on) return wake();
      cancelAnimationFrame(raf);
      raf = 0;
    },
    dispose() {
      active = false;
      cancelAnimationFrame(raf);
    },
  };
  handle.resize();
  // Labels change width when their fonts arrive
  void document.fonts.ready.then(wake);
  requestAnimationFrame(opts.onReady);
  return handle;
}
