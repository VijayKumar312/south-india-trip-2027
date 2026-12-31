import * as THREE from "three";
import route from "@/data/route.json";
import { STOPS } from "@/data/stops";

/** Geographic box covered by the baked terrain (see scripts/bake-terrain.mjs). */
const BOX = { w: 71.6, e: 84, s: 5.7, n: 18.6 };
const MID = { lon: 77.5, lat: 12.3 };
const U = 10; // world units per degree of latitude
const KX = Math.cos((MID.lat * Math.PI) / 180) * U;
const HMAX = 2700;
const YS = (U / 111000) * 7; // metres to world units, relief exaggerated 7x

const wx = (lon: number) => (lon - MID.lon) * KX;
const wz = (lat: number) => -(lat - MID.lat) * U;

/** Whole route flattened, plus the index at which each stop sits. */
const PTS: number[][] = [];
const STOP_INDEX: number[] = [0];
route.forEach((leg) => {
  leg.pts.forEach((p, i) => {
    if (i || !PTS.length) PTS.push(p);
  });
  STOP_INDEX.push(PTS.length - 1);
});

type Mood = { sky: string; sun: string; az: number; el: number; amb: number };
const MOODS: Record<string, Mood> = {
  day: { sky: "#cfe0e2", sun: "#fff4dc", az: 300, el: 42, amb: 0.5 },
  dry: { sky: "#e6dcc4", sun: "#ffedc4", az: 290, el: 38, amb: 0.48 },
  mist: { sky: "#c3d3d0", sun: "#f3f6ea", az: 40, el: 34, amb: 0.62 },
  gold: { sky: "#f0cf9a", sun: "#ffd08a", az: 272, el: 20, amb: 0.46 },
  dusk: { sky: "#e3b3a0", sun: "#ffc79c", az: 262, el: 18, amb: 0.56 },
};

const vert = /* glsl */ `
varying vec2 vUv; varying vec3 vW;
void main(){ vUv = uv; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;

const frag = /* glsl */ `
uniform sampler2D uMap; uniform vec3 uSky, uSun, uDir, uEye; uniform float uAmb, uDist, uTime;
varying vec2 vUv; varying vec3 vW;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec3 t = texture2D(uMap, vUv).rgb;
  float h = t.b * t.b; // 0..1 of 2700 m
  vec2 g = t.rg*2.-1.;
  vec3 n = normalize(vec3(g.x, sqrt(max(.05,1.-dot(g,g))), -g.y));
  float lon = mix(71.6,84.,vUv.x), lat = mix(5.7,18.6,vUv.y);
  // Western Ghats crest: wet and green to the west, dry Deccan to the east
  float crest = lat>11. ? mix(76.45,75.1,clamp((lat-11.)/2.2,0.,1.)) : mix(77.5,76.45,clamp((lat-8.1)/2.9,0.,1.));
  crest = lat>13.2 ? 75.1-(lat-13.2)*.35 : crest;
  float wob = noise(vW.xz*1.45)*.5 + noise(vW.xz*4.8)*.25;
  float wet = smoothstep(.45,-.25, lon-crest + (wob-.37)*.6);
  wet = max(wet, smoothstep(.2,.42,h));
  vec3 low = mix(vec3(.70,.60,.40), vec3(.17,.40,.22), wet);
  low = mix(low, low*vec3(.72,.86,.68), wob);
  vec3 high = mix(vec3(.30,.47,.25), vec3(.50,.60,.33), smoothstep(.45,.85,h));
  vec3 land = mix(low, high, smoothstep(.12,.5,h));
  float d = max(dot(n,uDir),0.);
  float flat_ = uDir.y;
  float shade = clamp(d/ max(flat_,.35), 0., 1.9);
  vec3 col = land * (uAmb*mix(vec3(1.),uSky,.6) + uSun*shade*.72);
  // sea, with a bright shelf taken from a blurred copy of the land mask
  float land_ = smoothstep(.010,.030,t.b);
  float shelf = smoothstep(.0,.13, texture2D(uMap, vUv, 4.5).b);
  float w = noise(vW.xz*2.2+uTime*.12)*.5+noise(vW.xz*5.+vec2(-uTime*.18,uTime*.1))*.5;
  vec3 sea = mix(vec3(.012,.115,.165), vec3(.07,.36,.37), shelf);
  sea = mix(sea, uSky*.5, .07) + uSun*pow(w,7.)*.8*smoothstep(70.,14.,uDist);
  col = mix(sea, col, land_);
  float dist = length(uEye-vW);
  float fog = smoothstep(uDist*1.15, uDist*3.4+4., dist);
  float edge = smoothstep(.93,.995, vUv.y) * land_;
  col = mix(col, uSky, max(fog*.92, edge));
  gl_FragColor = vec4(col,1.);
  #include <colorspace_fragment>
}`;

const roadVert = /* glsl */ `
attribute vec3 aOff; attribute float aP; uniform float uR, uP; varying float vP; varying float vL;
void main(){ vP=aP; vL=aOff.y; vec3 p=position+aOff*uR; p.y+=uR*(aP<=uP?2.4:1.2); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
const roadFrag = /* glsl */ `
uniform float uP; varying float vP; varying float vL;
void main(){ vec3 c = vP<=uP ? vec3(1.,.60,.0) : vec3(1.); gl_FragColor=vec4(c*(.82+.18*vL),1.);
  #include <colorspace_fragment>
}`;

/** A small white Ambassador. */
function buildCar() {
  const car = new THREE.Group();
  const paint = new THREE.MeshLambertMaterial({ color: "#ffffff" });
  const glass = new THREE.MeshLambertMaterial({ color: "#20313a" });
  const tyre = new THREE.MeshLambertMaterial({ color: "#15181a" });
  const shape = new THREE.Shape();
  shape.moveTo(-1.05, 0.2);
  shape.lineTo(-1.05, 0.55);
  shape.quadraticCurveTo(-1.0, 0.72, -0.62, 0.74);
  shape.quadraticCurveTo(-0.45, 1.12, -0.12, 1.14);
  shape.lineTo(0.12, 1.12);
  shape.quadraticCurveTo(0.34, 1.05, 0.46, 0.76);
  shape.quadraticCurveTo(1.0, 0.74, 1.08, 0.5);
  shape.lineTo(1.08, 0.2);
  shape.closePath();
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.72, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 3 }),
    paint,
  );
  body.position.z = -0.36;
  car.add(body);
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.22, 0.92), glass);
  win.position.set(-0.03, 0.89, 0);
  car.add(win);
  const wheel = new THREE.CylinderGeometry(0.2, 0.2, 0.14, 18).rotateX(Math.PI / 2);
  for (const x of [-0.66, 0.68])
    for (const z of [-0.42, 0.42]) {
      const w = new THREE.Mesh(wheel, tyre);
      w.position.set(x, 0.2, z);
      car.add(w);
    }
  return car;
}

export type Frame = { s: number; km: number; alt: number; toNext: number; next: number };
export type SceneHandle = { setTarget(s: number): void; resize(): void; setActive(on: boolean): void; dispose(): void };

const KM_AT = [0];
route.forEach((l) => KM_AT.push(KM_AT[KM_AT.length - 1] + l.km));

export function readout(s: number): Frame {
  const last = route.length;
  const i = Math.min(last - 1, Math.floor(s));
  const f = Math.min(1, s - i);
  const pts = route[i].pts;
  const next = f < 0.002 ? i : i + 1;
  return {
    s,
    km: KM_AT[i] + route[i].km * f,
    alt: pts[Math.min(pts.length - 1, Math.round(f * (pts.length - 1)))][2],
    toNext: f < 0.002 ? 0 : route[i].km * (1 - f),
    next,
  };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

export async function createScene(
  canvas: HTMLCanvasElement,
  pins: HTMLElement[],
  opts: { reduced: boolean; onFrame(f: Frame): void; onReady(): void },
  signal: AbortSignal,
): Promise<SceneHandle> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.3, 900);

  const load = async (src: string) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
  };
  let hImg: HTMLImageElement, nImg: HTMLImageElement;
  try {
    [hImg, nImg] = await Promise.all([load("/terrain/height.png"), load("/terrain/normal.webp")]);
    if (signal.aborted) throw new DOMException("aborted", "AbortError");
  } catch (e) {
    renderer.dispose();
    throw e;
  }

  const gw = hImg.width, gh = hImg.height;
  const c2 = document.createElement("canvas");
  c2.width = gw;
  c2.height = gh;
  const ctx = c2.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(hImg, 0, 0);
  const px = ctx.getImageData(0, 0, gw, gh).data;
  const H = new Float32Array(gw * gh);
  for (let i = 0; i < H.length; i++) H[i] = (px[i * 4] / 255) ** 2 * HMAX * YS;
  const heightAt = (lon: number, lat: number) => {
    const x = Math.min(gw - 1.001, Math.max(0, ((lon - BOX.w) / (BOX.e - BOX.w)) * (gw - 1)));
    const y = Math.min(gh - 1.001, Math.max(0, ((BOX.n - lat) / (BOX.n - BOX.s)) * (gh - 1)));
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = j * gw + i;
    return lerp(lerp(H[a], H[a + 1], u), lerp(H[a + gw], H[a + gw + 1], u), v);
  };

  // Terrain
  const pos = new Float32Array(gw * gh * 3), uv = new Float32Array(gw * gh * 2);
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const k = j * gw + i, u = i / (gw - 1), v = j / (gh - 1);
      // The outer ring is stretched to the horizon, so the sea has no visible edge
      const ox = i === 0 ? -400 : i === gw - 1 ? 400 : 0, oz = j === 0 ? -400 : j === gh - 1 ? 400 : 0;
      pos.set([wx(lerp(BOX.w, BOX.e, u)) + ox, H[k], wz(lerp(BOX.n, BOX.s, v)) + oz], k * 3);
      uv.set([u, 1 - v], k * 2);
    }
  const idx = new Uint32Array((gw - 1) * (gh - 1) * 6);
  let q = 0;
  for (let j = 0; j < gh - 1; j++)
    for (let i = 0; i < gw - 1; i++) {
      const a = j * gw + i;
      idx[q++] = a; idx[q++] = a + gw; idx[q++] = a + 1;
      idx[q++] = a + 1; idx[q++] = a + gw; idx[q++] = a + gw + 1;
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const tex = new THREE.Texture(nImg);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  const uni = {
    uMap: { value: tex },
    uSky: { value: new THREE.Color() },
    uSun: { value: new THREE.Color() },
    uDir: { value: new THREE.Vector3() },
    uEye: { value: camera.position },
    uAmb: { value: 0.5 },
    uDist: { value: 10 },
    uTime: { value: 0 },
  };
  const ground = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: uni }));
  ground.frustumCulled = false;
  scene.add(ground);

  // Road
  const P = PTS.map(([lon, lat]) => new THREE.Vector3(wx(lon), heightAt(lon, lat), wz(lat)));
  const R = 6, n = P.length;
  const rp = new Float32Array(n * R * 3), ro = new Float32Array(n * R * 3), ra = new Float32Array(n * R);
  const ri: number[] = [];
  const tan = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    tan.subVectors(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]).setY(0);
    if (tan.lengthSq() < 1e-10) tan.set(0, 0, 1);
    side.crossVectors(up, tan).normalize();
    for (let r = 0; r < R; r++) {
      const a = (r / R) * Math.PI * 2, k = i * R + r;
      rp.set([P[i].x, P[i].y, P[i].z], k * 3);
      ro.set([side.x * Math.cos(a), Math.sin(a), side.z * Math.cos(a)], k * 3);
      ra[k] = i;
      if (i < n - 1) {
        const b = i * R + ((r + 1) % R);
        ri.push(k, b, k + R, b, b + R, k + R);
      }
    }
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute("position", new THREE.BufferAttribute(rp, 3));
  rg.setAttribute("aOff", new THREE.BufferAttribute(ro, 3));
  rg.setAttribute("aP", new THREE.BufferAttribute(ra, 1));
  rg.setIndex(ri);
  const ru = { uR: { value: 0.05 }, uP: { value: 0 } };
  const road = new THREE.Mesh(
    rg,
    new THREE.ShaderMaterial({ vertexShader: roadVert, fragmentShader: roadFrag, uniforms: ru, side: THREE.DoubleSide }),
  );
  road.frustumCulled = false;
  scene.add(road);

  const car = buildCar();
  scene.add(car, new THREE.HemisphereLight("#ffffff", "#8a9a80", 2.2));
  const lamp = new THREE.DirectionalLight("#ffffff", 2.4);
  scene.add(lamp);

  const sunFor = (m: Mood) => {
    const a = (m.az * Math.PI) / 180, e = (m.el * Math.PI) / 180;
    return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
  };
  const looks = STOPS.map((s) => {
    const m = MOODS[s.view.mood];
    return { sky: new THREE.Color(m.sky), sun: new THREE.Color(m.sun), dir: sunFor(m), amb: m.amb, ...s.view };
  });

  const LAST = STOPS.length - 1;
  let W = 1, Hh = 1, target = 0, s = 0, raf = 0, active = true, prev = 0, first = true;
  const at = new THREE.Vector3(), ahead = new THREE.Vector3(), look = new THREE.Vector3(), v = new THREE.Vector3();
  const heading = new THREE.Quaternion(), mtx = new THREE.Matrix4();
  const centre = new THREE.Vector3(wx(77.35), 0, wz(12.0));

  const along = (f: number, out: THREE.Vector3) => {
    const i = Math.max(0, Math.min(n - 1.001, f)), k = Math.floor(i);
    return out.lerpVectors(P[k], P[k + 1], i - k);
  };

  function draw(now: number) {
    raf = active ? requestAnimationFrame(draw) : 0;
    const dt = Math.min(0.05, (now - prev) / 1000 || 0.016);
    prev = now;
    if (opts.reduced) s = Math.round(target);
    else s += (target - s) * (first ? 1 : 1 - Math.exp(-dt * 4.5));
    first = false;
    if (Math.abs(target - s) < 0.0004) s = target;

    const i = Math.min(LAST - 1, Math.floor(s)), f = s - i, e = ease(f);
    const a = looks[i], b = looks[i + 1];
    const fi = lerp(STOP_INDEX[i], STOP_INDEX[i + 1], f);
    along(fi, at);
    const tall = W / Hh < 0.8;

    // 0 = follow the car, 1 = see the whole route
    const over = Math.max(1 - ease(Math.min(1, s / 0.7)), ease(Math.max(0, (s - (LAST - 0.75)) / 0.75)));
    let dist = lerp(a.dist, b.dist, e) + Math.sin(Math.PI * f) * Math.min(26, route[i].km * 0.055);
    dist = lerp(dist, tall ? 240 : 172, over) * (tall ? 1.15 : 1);
    const pitch = (lerp(lerp(a.pitch, b.pitch, e), 60, over) * Math.PI) / 180;
    const az = (lerp(lerp(a.az, b.az, e), 0, over) * Math.PI) / 180;
    look.copy(at).lerp(centre, over);
    camera.position.set(
      look.x + Math.sin(az) * Math.cos(pitch) * dist,
      look.y + Math.sin(pitch) * dist,
      look.z + Math.cos(az) * Math.cos(pitch) * dist,
    );
    camera.lookAt(look);
    // keep the car clear of the stop panel
    if (tall) camera.setViewOffset(W, Hh, 0, lerp(Hh * 0.26, Hh * 0.17, over), W, Hh);
    else camera.setViewOffset(W, Hh, -Math.min(270, W * 0.2), over * -10, W, Hh);
    camera.updateMatrixWorld();

    uni.uSky.value.lerpColors(a.sky, b.sky, e);
    uni.uSun.value.lerpColors(a.sun, b.sun, e);
    uni.uDir.value.lerpVectors(a.dir, b.dir, e).normalize();
    uni.uAmb.value = lerp(a.amb, b.amb, e);
    uni.uDist.value = dist;
    if (!opts.reduced) uni.uTime.value += dt;
    renderer.setClearColor(uni.uSky.value);
    ru.uR.value = dist * (over > 0.5 ? 0.0021 : 0.0028);
    ru.uP.value = fi;
    lamp.position.copy(uni.uDir.value).multiplyScalar(20);

    along(fi + 1.5, ahead);
    along(fi - 1.5, v);
    ahead.sub(v);
    if (ahead.lengthSq() > 1e-9) {
      const x = ahead.normalize(), z = new THREE.Vector3().crossVectors(x, up).normalize();
      mtx.makeBasis(x, new THREE.Vector3().crossVectors(z, x), z);
      heading.setFromRotationMatrix(mtx);
      car.quaternion.slerp(heading, opts.reduced ? 1 : 1 - Math.exp(-dt * 9));
    }
    car.position.copy(at);
    car.position.y += ru.uR.value * 2;
    car.scale.setScalar(dist * lerp(0.024, 0.014, over));
    renderer.render(scene, camera);

    // Place labels, nearest first, hiding any that would collide
    const near = Math.round(s);
    const boxes: number[][] = [];
    const order = pins.map((_, k) => k).sort((x, y) =>
      over > 0.5 ? STOPS[y].rank - STOPS[x].rank : Math.abs(x - near) - Math.abs(y - near));
    for (const k of order) {
      const el = pins[k];
      v.copy(P[STOP_INDEX[k]]);
      v.y += dist * (k === near && over < 0.5 ? 0.042 : 0.012);
      v.project(camera);
      const x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * Hh;
      const w = el.offsetWidth, h = el.offsetHeight + 12;
      const bx = [x - w / 2 - 4, y - h - 4, x + w / 2 + 4, y];
      const show =
        v.z < 1 && bx[0] > 0 && bx[2] < W && y > 110 && y < Hh - 90 &&
        !boxes.some((o) => bx[0] < o[2] && bx[2] > o[0] && bx[1] < o[3] && bx[3] > o[1]);
      if (show) boxes.push(bx);
      el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
      el.dataset.show = show ? "1" : "";
      el.dataset.near = k === near && over < 0.5 ? "1" : "";
    }
    canvas.parentElement!.dataset.over = over > 0.5 ? "1" : "";
    opts.onFrame(readout(s));
  }

  const handle: SceneHandle = {
    setTarget(t) {
      target = Math.max(0, Math.min(LAST, t));
    },
    resize() {
      W = canvas.clientWidth || 1;
      Hh = canvas.clientHeight || 1;
      renderer.setSize(W, Hh, false);
      camera.aspect = W / Hh;
      camera.updateProjectionMatrix();
    },
    setActive(on) {
      if (on === active && (raf || !on)) return;
      active = on;
      cancelAnimationFrame(raf);
      raf = 0;
      if (on) raf = requestAnimationFrame(draw);
    },
    dispose() {
      active = false;
      cancelAnimationFrame(raf);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      tex.dispose();
      renderer.dispose();
    },
  };
  handle.resize();
  raf = requestAnimationFrame((t) => {
    draw(t);
    opts.onReady();
  });
  return handle;
}
