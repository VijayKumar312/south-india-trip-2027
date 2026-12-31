import * as THREE from "three";

/**
 * A blue seven-seat MPV in the proportions of a Maruti Suzuki Ertiga
 * (4.40 x 1.74 x 1.69 m, wheelbase 2.74 m). Units are metres, +x is forward.
 * The body is one lofted surface, and glass, lamps and trim are patches laid on it.
 */
const AXLE = 1.37, WHEEL_R = 0.32, ARCH_R = 0.385, NOSE = 2.2;

const TOP: [number, number][] = [
  [-2.2, 0.92], [-2.17, 1.08], [-2.1, 1.28], [-1.99, 1.5], [-1.84, 1.61], [-1.3, 1.675], [-0.3, 1.69], [0.2, 1.66],
  [0.5, 1.58], [0.85, 1.37], [1.18, 1.155], [1.3, 1.105], [1.75, 1.045], [2.02, 0.975], [2.14, 0.89], [2.2, 0.77],
];

/** Monotone interpolation through TOP, so the roofline has no kinks or overshoot. */
const slope = TOP.map((_, i) => {
  const d = (k: number) => (TOP[k + 1][1] - TOP[k][1]) / (TOP[k + 1][0] - TOP[k][0]);
  if (i === 0) return d(0);
  if (i === TOP.length - 1) return d(i - 1);
  const a = d(i - 1), b = d(i);
  return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
});
function top(x: number) {
  let i = 0;
  while (i < TOP.length - 2 && x > TOP[i + 1][0]) i++;
  const [x0, y0] = TOP[i], [x1, y1] = TOP[i + 1], h = x1 - x0, t = Math.min(1, Math.max(0, (x - x0) / h));
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * slope[i] + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * slope[i + 1];
}
function bottom(x: number) {
  const sill = 0.2 + 0.12 * Math.pow(Math.abs(x) / NOSE, 8);
  const d = Math.abs(Math.abs(x) - AXLE);
  return d < ARCH_R ? Math.max(sill, WHEEL_R + Math.sqrt(ARCH_R * ARCH_R - d * d)) : sill;
}
const BELT = 0.98;
function half(x: number, y: number) {
  const plan = 0.865 * Math.pow(1 - Math.pow(Math.abs(x) / 2.235, 10), 0.3);
  const flare = 0.02 * Math.exp(-Math.pow((Math.abs(x) - AXLE) / 0.42, 2)) * Math.max(0, 1 - Math.pow(y / BELT, 6));
  if (y > BELT) return plan - (y - BELT) * 0.27;
  const k = (BELT - y) / 0.75;
  return plan - 0.05 * k * k - 0.012 * Math.exp(-Math.pow((y - 0.56) / 0.09, 2)) + flare;
}
const round = (x: number) => Math.min(0.11, (top(x) - bottom(x)) * 0.35);
const sideTop = (x: number) => top(x) - round(x);
function crown(x: number, z: number) {
  const edge = half(x, sideTop(x)) - round(x);
  return top(x) - 0.03 * Math.pow(Math.min(1, Math.abs(z) / Math.max(0.05, edge)), 2);
}

function grid(nu: number, nv: number, at: (u: number, v: number) => [number, number, number]) {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) pos.push(...at(i / nu, j / nv));
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j, b = a + nv + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function shell() {
  const S = 26, C = 8, R = 10, half_ = S + C + R;
  return grid(260, half_ * 2, (u, v) => {
    // crowd stations towards both ends, where the shape turns fastest
    const x = NOSE * Math.sin((u - 0.5) * Math.PI);
    const k = Math.round(v * half_ * 2), sgn = k <= half_ ? 1 : -1, m = k <= half_ ? k : half_ * 2 - k;
    const b = bottom(x), st = Math.max(b, sideTop(x)), r = round(x), w = half(x, st);
    if (m <= S) {
      const y = b + (st - b) * (m / S);
      return [x, y, sgn * half(x, y)];
    }
    if (m <= S + C) {
      const a = ((m - S) / C) * (Math.PI / 2);
      return [x, st + Math.sin(a) * (r - 0.03), sgn * (w - r * (1 - Math.cos(a)))];
    }
    const z = (w - r) * (1 - (m - S - C) / R);
    return [x, crown(x, z), sgn * z];
  });
}

export function buildCar() {
  const car = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...o });
  const paint = new THREE.MeshPhysicalMaterial({
    color: "#0c40b8", metalness: 0.5, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide,
  });
  const glass = std({ color: "#0b1116", metalness: 0.6, roughness: 0.08 });
  const black = std({ color: "#14171a", roughness: 0.75 });
  const seam = std({ color: "#071d4d", roughness: 0.9 });
  const chrome = std({ color: "#e4e8ec", metalness: 1, roughness: 0.18 });
  const alloy = std({ color: "#c3c9cf", metalness: 0.85, roughness: 0.3 });
  const rubber = std({ color: "#131415", roughness: 0.95 });
  const lamp = std({ color: "#f4f9ff", emissive: "#dcecff", emissiveIntensity: 0.55, roughness: 0.1 });
  const red = std({ color: "#c20d12", emissive: "#c20d12", emissiveIntensity: 0.5, roughness: 0.2 });
  const plate = std({ color: "#ffffff", roughness: 0.6 });

  const add = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    car.add(o);
    return o;
  };
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) =>
    add(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  type Fn = (x: number) => number;
  /** Lay a patch on both flanks between two heights. */
  const flank = (x0: number, x1: number, lo: Fn, hi: Fn, m: THREE.Material, lift = 0.008) => {
    for (const s of [1, -1])
      add(grid(28, 8, (u, v) => {
        const x = x0 + (x1 - x0) * u, h = Math.min(hi(x), sideTop(x)), l = Math.min(lo(x), h), y = l + (h - l) * v;
        return [x + Math.sign(x) * lift * 0.6, y, s * (half(x, y) + lift)];
      }), m);
  };
  /** Lay a patch across the upper surface: windscreen, tailgate glass. */
  const across = (x0: number, x1: number, inset: number, m: THREE.Material, lift = 0.008) =>
    add(grid(20, 16, (u, v) => {
      const x = x0 + (x1 - x0) * u, w = half(x, sideTop(x)) - round(x) - inset, z = w * (v * 2 - 1);
      return [x + Math.sign(x) * lift, crown(x, z) + lift, z];
    }), m);

  add(shell(), paint);
  // close the two ends and darken the wheel wells and underside
  for (const s of [1, -1]) {
    const x = NOSE * s, y0 = bottom(x), y1 = top(x);
    add(grid(14, 14, (u, v) => {
      const y = y0 + (y1 - y0) * v, h = y > sideTop(x) ? half(x, sideTop(x)) - round(x) * Math.pow((y - sideTop(x)) / round(x), 2) : half(x, y);
      return [x + s * 0.03 * (1 - Math.pow(2 * u - 1, 2)), y, h * (2 * u - 1)];
    }), paint);
  }
  box(3.7, 0.62, 1.36, black, 0, 0.53, 0);

  // Glass. The black band reads as Ertiga's floating roof at the rear pillar.
  const winTop: Fn = (x) => Math.min(1.5, top(x) - 0.15);
  flank(-2.0, 0.98, () => 0.975, (x) => winTop(x) + 0.035, black, 0.005);
  for (const [a, b] of [[-0.02, 0.9], [-0.98, -0.1], [-1.84, -1.06]]) flank(a, b, () => 1.0, winTop, glass, 0.012);
  flank(-1.98, 0.97, () => 0.962, () => 0.98, chrome, 0.014);
  across(0.46, 1.17, 0.0, glass);
  across(-2.13, -1.97, 0.04, glass, 0.012);
  // roof spoiler over the tailgate
  across(-1.96, -1.84, 0.02, paint, 0.03);

  // Doors, handles, sills
  for (const x of [0.98, -0.06, -1.0]) flank(x - 0.007, x + 0.007, () => 0.3, () => 0.97, seam, 0.004);
  flank(-0.98, 1.0, () => 0.2, () => 0.285, black, 0.012);
  for (const s of [1, -1]) {
    for (const x of [0.14, -0.8]) box(0.17, 0.028, 0.03, chrome, x, 0.86, s * (half(x, 0.86) + 0.016));
    const mirror = add(new THREE.SphereGeometry(0.1, 20, 14), paint, 0.8, 1.06, s * 0.97);
    mirror.scale.set(0.75, 0.72, 1.15);
    box(0.05, 0.03, 0.14, black, 0.82, 1.01, s * 0.86);
  }

  // Face: swept headlamps, chrome-studded grille, lower intake
  flank(1.76, 2.19, (x) => 0.74 + (2.19 - x) * 0.1, (x) => 0.86 + (2.19 - x) * 0.07, black, 0.008);
  flank(1.84, 2.18, (x) => 0.76 + (2.19 - x) * 0.1, (x) => 0.84 + (2.19 - x) * 0.07, lamp, 0.016);
  const fx = NOSE + 0.025;
  box(0.05, 0.15, 0.86, black, fx, 0.635, 0);
  for (const y of [0.585, 0.635, 0.685]) for (let i = -4; i <= 4; i++) box(0.02, 0.018, 0.066, chrome, fx + 0.024, y, i * 0.093);
  box(0.03, 0.02, 0.9, chrome, fx + 0.02, 0.72, 0);
  const badge = add(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 24).rotateZ(Math.PI / 2), chrome, fx + 0.035, 0.635, 0);
  badge.scale.z = 1.25;
  box(0.05, 0.11, 0.8, black, fx, 0.385, 0);
  box(0.02, 0.09, 0.42, plate, fx + 0.03, 0.49, 0);
  flank(2.0, 2.17, () => 0.4, () => 0.5, black, 0.01);

  // Tail: L-shaped lamps, chrome strip, plate, bumper
  flank(-2.18, -2.03, () => 0.8, () => 1.2, red, 0.014);
  flank(-2.18, -1.82, () => 0.8, () => 0.9, red, 0.014);
  box(0.03, 0.03, 0.86, chrome, -NOSE - 0.03, 0.84, 0);
  box(0.02, 0.1, 0.44, plate, -NOSE - 0.035, 0.7, 0);
  box(0.05, 0.12, 0.88, black, -NOSE - 0.02, 0.39, 0);

  // Wheels
  const tyre = new THREE.LatheGeometry(
    [[0.2, -0.1], [0.285, -0.105], [0.312, -0.085], [WHEEL_R, -0.05], [WHEEL_R, 0.05], [0.312, 0.085], [0.285, 0.105], [0.2, 0.1]].map(([r, y]) => new THREE.Vector2(r, y)),
    40,
  ).rotateX(Math.PI / 2);
  const rim = new THREE.TorusGeometry(0.212, 0.016, 10, 40);
  const well = new THREE.CylinderGeometry(0.21, 0.21, 0.12, 32).rotateX(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(0.045, 0.05, 0.03, 20).rotateX(Math.PI / 2);
  const spoke = new THREE.BoxGeometry(0.17, 0.03, 0.022).translate(0.12, 0, 0);
  for (const x of [AXLE, -AXLE])
    for (const s of [1, -1]) {
      const w = new THREE.Group();
      w.position.set(x, WHEEL_R, s * 0.765);
      const part = (g: THREE.BufferGeometry, m: THREE.Material, z = 0, a = 0) => {
        const o = new THREE.Mesh(g, m);
        o.position.z = s * z;
        o.rotation.z = a;
        w.add(o);
      };
      part(tyre, rubber);
      part(well, black);
      part(rim, alloy, 0.092);
      part(hub, alloy, 0.092);
      for (let i = 0; i < 5; i++) for (const d of [-0.13, 0.13]) part(spoke, alloy, 0.084, (i / 5) * Math.PI * 2 + d);
      wheels.push(w);
      car.add(w);
    }

  // Soft contact shadow
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 6, 32, 32, 32);
  g.addColorStop(0, "rgba(0,0,0,.62)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const shadow = add(
    new THREE.PlaneGeometry(6, 3).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }),
    0, 0.02, 0,
  );
  shadow.renderOrder = 1;

  return { car, spin: (metres: number) => wheels.forEach((w) => { w.rotation.z -= metres / WHEEL_R; }) };
}
