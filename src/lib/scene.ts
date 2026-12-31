import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Plan } from "@/data/plans";
import { buildCar } from "./car";

/** Boxes covered by the baked terrain (see scripts/bake-terrain.mjs). */
const BOX = { w: 71.6, e: 84, s: 5.7, n: 18.6 };
const DET = { w: 75.4, e: 78.2, s: 7.7, n: 12.9 };
const MID = { lon: 77.5, lat: 12.3 };
const U = 10; // world units per degree of latitude
const KX = Math.cos((MID.lat * Math.PI) / 180) * U;
const RELIEF = 4.5; // vertical exaggeration, must match the bake script
const YS = (U / 111000) * RELIEF;

const wx = (lon: number) => (lon - MID.lon) * KX;
const wz = (lat: number) => -(lat - MID.lat) * U;

/** Whole route flattened, plus the index at which each stop sits. */
function flatten(plan: Plan) {
  const pts: number[][] = [], stopAt = [0];
  plan.legs.forEach((leg) => {
    leg.pts.forEach((p, i) => {
      if (i || !pts.length) pts.push(p);
    });
    stopAt.push(pts.length - 1);
  });
  return { pts, stopAt };
}

type Mood = { sky: string; sun: string; az: number; el: number; amb: number; mist: number };
const MOODS: Record<string, Mood> = {
  day: { sky: "#bcd0de", sun: "#fff6e6", az: 300, el: 46, amb: 0.62, mist: 0.1 },
  dry: { sky: "#cbd1d0", sun: "#fff1d9", az: 300, el: 44, amb: 0.6, mist: 0 },
  mist: { sky: "#c9d5da", sun: "#fdf6ea", az: 70, el: 34, amb: 0.72, mist: 0.85 },
  gold: { sky: "#dccfb8", sun: "#ffe3b3", az: 278, el: 27, amb: 0.6, mist: 0.2 },
  dusk: { sky: "#d8b9a8", sun: "#ffc999", az: 268, el: 19, amb: 0.66, mist: 0.25 },
};

const box = (b: typeof BOX) => `vec4(${[b.w, b.s, b.e - b.w, b.n - b.s].map((v) => v.toFixed(3)).join(",")})`;

const vert = /* glsl */ `
attribute vec2 aGeo; varying vec2 vGeo; varying vec3 vW;
void main(){ vGeo = aGeo; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;

const frag = /* glsl */ `
uniform sampler2D uNor, uCol, uRel, uNor2, uCol2, uRel2;
uniform vec3 uSky, uSun, uDir, uEye; uniform float uAmb, uMist, uDist, uTime, uDet;
varying vec2 vGeo; varying vec3 vW;
const vec4 A = ${box(BOX)}; const vec4 B = ${box(DET)};
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
const mat2 M = mat2(.8,.6,-.6,.8);
float fbm(vec2 p){ float a=.5,v=0.; for(int i=0;i<3;i++){ v+=a*noise(p); p=M*p*2.03+7.1; a*=.5; } return v; }
float swell(vec2 p){ return fbm(p+vec2(uTime*.10,uTime*.05))+fbm(M*p*1.7-vec2(uTime*.12,-uTime*.04))*.6; }
void main(){
  vec2 ua=(vGeo-A.xy)/A.zw, ub=(vGeo-B.xy)/B.zw;
  vec2 e=min(ub,1.-ub);
  float k = uDet*smoothstep(0.,.05,min(e.x,e.y));
  vec3 t = mix(texture2D(uNor,ua).rgb, texture2D(uNor2,ub).rgb, k);
  t.b = mix(texture2D(uRel,ua).r, texture2D(uRel2,ub).r, k);
  vec3 alb = mix(texture2D(uCol,ua).rgb, texture2D(uCol2,ub).rgb, k);
  vec2 g = t.rg*2.-1.;
  vec3 n = normalize(vec3(g.x, sqrt(max(.05,1.-dot(g,g))), -g.y));
  vec3 V = normalize(uEye-vW);
  float near = smoothstep(45.,8.,uDist);
  float land = smoothstep(.05,.11,t.b);
  float wide = texture2D(uRel,ua,3.5).r, low = texture2D(uRel,ua,1.8).r, shelf = texture2D(uRel,ua,4.6).r;
  float shore = mix(texture2D(uRel,ua,1.5).r, texture2D(uRel2,ub,2.2).r, k);
  vec3 col = vec3(0.), sea = vec3(0.);

  if (land > 0.) {
  // canopy and field grain, so the ground holds up when the camera is low
  float grain = noise(vW.xz*46.)*.6+noise(vW.xz*110.)*.4;
  alb = max(vec3(0.), mix(vec3(dot(alb,vec3(.3,.59,.11))), alb, 1.04));
  alb *= 1.+(grain-.5)*.34*near;
  // slow cloud shadows
  float cloud = smoothstep(.5,.72,fbm(vW.xz*.32+uTime*vec2(.012,.005)));
  float sun = max(dot(n,uDir),0.)/max(uDir.y,.3)*.68*(1.-.38*cloud*(.4+.6*near));
  // valleys sit lower than a blurred copy of the terrain around them
  float hollow = wide-t.b, basin = wide-low;
  float ao = 1.-clamp(hollow*1.6,0.,.35);
  col = alb*(uSun*sun*2.25 + mix(vec3(1.),uSky,.7)*uAmb*1.15*ao);
  float mist = uMist*near*smoothstep(.0,.09,basin)*smoothstep(.22,.42,wide)*smoothstep(.34,.7,fbm(vW.xz*1.5+uTime*vec2(.03,.012)));
  col = mix(col, uSky*.96, clamp(mist,0.,1.)*.5);
  }

  if (land < 1.) {
  float f = mix(.5,3.2,near), h0=swell(vW.xz*f), d=.09;
  vec2 slope = vec2(swell((vW.xz+vec2(d/f,0.))*f)-h0, swell((vW.xz+vec2(0.,d/f))*f)-h0);
  vec3 wn = normalize(vec3(-slope.x*1.5*near, 1., -slope.y*1.5*near));
  sea = mix(vec3(.004,.058,.115), vec3(.010,.140,.180), smoothstep(.0,.20,shelf));
  sea = mix(sea, vec3(.055,.250,.235), smoothstep(.01,.12,shore)*.75);
  sea *= .75+uAmb*.4;
  float fres = .03+.55*pow(1.-max(dot(wn,V),0.),4.);
  sea = mix(sea, uSky*.8, fres);
  sea += uSun*pow(max(dot(reflect(-uDir,wn),V),0.),90.)*.55*near;
  float surf = smoothstep(.03,.09,shore)*(1.-land)*smoothstep(.45,.7,noise(vW.xz*14.+uTime*.25));
  sea = mix(sea, vec3(.80,.86,.86), surf*.5*near);
  }
  col = mix(sea, col, land);

  // air between the eye and the ground
  float dist = length(uEye-vW);
  float haze = 1.-exp(-pow(max(0.,dist-uDist*.75)/(uDist*1.9+4.),1.35));
  float north = smoothstep(.93,.995, ua.y)*land;
  col = mix(col, uSky, max(haze*mix(.28,.8,near), north));
  gl_FragColor = vec4(col,1.);
  #include <colorspace_fragment>
}`;

const roadVert = /* glsl */ `
attribute vec3 aOff; attribute float aP; uniform float uR, uP; varying float vP; varying float vL;
void main(){ vP=aP; vL=aOff.y; vec3 p=position+aOff*uR; p.y+=uR*(aP<=uP?2.4:1.2);
  p+=normalize(cameraPosition-p)*uR*10.; // slide along the view ray: same place on screen, clear of small ridges
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
const roadFrag = /* glsl */ `
uniform float uP; varying float vP; varying float vL;
void main(){ vec3 c = vP<=uP ? vec3(1.,.60,.0) : vec3(1.); gl_FragColor=vec4(c*(.82+.18*vL),1.);
  #include <colorspace_fragment>
}`;

export type Frame = { s: number; km: number; alt: number; toNext: number; next: number };
export type SceneHandle = { setTarget(s: number): void; resize(): void; setActive(on: boolean): void; dispose(): void };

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

export async function createScene(
  canvas: HTMLCanvasElement,
  plan: Plan,
  pins: HTMLElement[],
  opts: { reduced: boolean; onFrame(f: Frame): void; onReady(): void },
  signal: AbortSignal,
): Promise<SceneHandle> {
  const STOPS = plan.stops, { pts: PTS, stopAt: STOP_INDEX } = flatten(plan);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  let ratio = Math.min(window.devicePixelRatio, 1.75);
  renderer.setPixelRatio(ratio);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.3, 900);

  const load = async (src: string) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
  };
  type Grid = { w: number; h: number; v: Float32Array; box: typeof BOX };
  const heights = (img: HTMLImageElement, b: typeof BOX): Grid => {
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0);
    const px = ctx.getImageData(0, 0, c.width, c.height).data;
    const v = new Float32Array(c.width * c.height);
    for (let i = 0; i < v.length; i++) v[i] = ((px[i * 4] * 256 + px[i * 4 + 1]) / 10) * YS;
    return { w: c.width, h: c.height, v, box: b };
  };
  const toTexture = (img: HTMLImageElement, color: boolean) => {
    const t = new THREE.Texture(img);
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    t.needsUpdate = true;
    return t;
  };
  let coarse: Grid, fine: Grid, baseNor: THREE.Texture, baseCol: THREE.Texture, baseRel: THREE.Texture;
  try {
    const [h1, h2, n1, c1, r1] = await Promise.all(
      ["base-height.png", "route-height.png", "base-normal.webp", "base-color.webp", "base-relief.webp"].map((f) => load(`/terrain/${f}`)),
    );
    if (signal.aborted) throw new DOMException("aborted", "AbortError");
    coarse = heights(h1, BOX);
    fine = heights(h2, DET);
    baseNor = toTexture(n1, false);
    baseCol = toTexture(c1, true);
    baseRel = toTexture(r1, false);
  } catch (e) {
    renderer.dispose();
    throw e;
  }

  const sample = (g: Grid, lon: number, lat: number) => {
    const x = Math.min(g.w - 1.001, Math.max(0, ((lon - g.box.w) / (g.box.e - g.box.w)) * (g.w - 1)));
    const y = Math.min(g.h - 1.001, Math.max(0, ((g.box.n - lat) / (g.box.n - g.box.s)) * (g.h - 1)));
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = j * g.w + i;
    return lerp(lerp(g.v[a], g.v[a + 1], u), lerp(g.v[a + g.w], g.v[a + g.w + 1], u), v);
  };
  const heightAt = (lon: number, lat: number) => {
    const edge = Math.min(lon - DET.w, DET.e - lon, lat - DET.s, DET.n - lat);
    const k = Math.min(1, Math.max(0, edge / 0.12));
    const c = k < 1 ? sample(coarse, lon, lat) : 0;
    return k > 0 ? lerp(c, sample(fine, lon, lat), k) : c;
  };

  // Terrain: one grid whose lines are packed closer together around the stops
  const lines = (a: number, b: number, d0: number, d1: number) => {
    const run = (x0: number, x1: number, step: number) => {
      const c = Math.round((x1 - x0) / step);
      return Array.from({ length: c }, (_, i) => lerp(x0, x1, i / c));
    };
    return [...run(a, d0, 0.05), ...run(d0, d1, 0.0095), ...run(d1, b, 0.05), b];
  };
  const lons = lines(BOX.w, BOX.e, DET.w, DET.e), lats = lines(BOX.s, BOX.n, DET.s, DET.n).reverse();
  const gw = lons.length, gh = lats.length;
  const pos = new Float32Array(gw * gh * 3), geoLL = new Float32Array(gw * gh * 2);
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const k = j * gw + i;
      // The outer ring is stretched to the horizon, so the sea has no visible edge
      const ox = i === 0 ? -400 : i === gw - 1 ? 400 : 0, oz = j === 0 ? -400 : j === gh - 1 ? 400 : 0;
      pos.set([wx(lons[i]) + ox, heightAt(lons[i], lats[j]), wz(lats[j]) + oz], k * 3);
      geoLL.set([lons[i], lats[j]], k * 2);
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
  geo.setAttribute("aGeo", new THREE.BufferAttribute(geoLL, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const textures = [baseNor, baseCol, baseRel];
  const uni = {
    uNor: { value: baseNor },
    uCol: { value: baseCol },
    uRel: { value: baseRel },
    uNor2: { value: baseNor },
    uCol2: { value: baseCol },
    uRel2: { value: baseRel },
    uDet: { value: 0 },
    uSky: { value: new THREE.Color() },
    uSun: { value: new THREE.Color() },
    uDir: { value: new THREE.Vector3() },
    uEye: { value: camera.position },
    uAmb: { value: 0.5 },
    uMist: { value: 0 },
    uDist: { value: 10 },
    uTime: { value: 0 },
  };
  const ground = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: uni }));
  ground.frustumCulled = false;
  scene.add(ground);

  // The sharper strip along the route arrives after first paint and fades in
  let detail = false;
  const size = renderer.capabilities.maxTextureSize < 4096 || Math.min(screen.width, screen.height) < 760 ? "-sm" : "";
  Promise.all(["normal", "color", "relief"].map((f) => load(`/terrain/route-${f}${size}.webp`)))
    .then(([a, b, c]) => {
      if (signal.aborted) return;
      uni.uNor2.value = toTexture(a, false);
      uni.uCol2.value = toTexture(b, true);
      uni.uRel2.value = toTexture(c, false);
      for (const u of [uni.uNor2, uni.uCol2, uni.uRel2]) {
        textures.push(u.value);
        renderer.initTexture(u.value);
      }
      detail = true;
    })
    .catch((e) => console.warn("Sharper terrain unavailable", e));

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

  const { car, spin } = buildCar();
  // Studio reflections for the paint, glass and chrome
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.75;
  room.dispose();
  pmrem.dispose();
  scene.add(car, new THREE.HemisphereLight("#ffffff", "#8a9a80", 0.9));
  const lamp = new THREE.DirectionalLight("#ffffff", 2.4);
  scene.add(lamp);

  const sunFor = (m: Mood) => {
    const a = (m.az * Math.PI) / 180, e = (m.el * Math.PI) / 180;
    return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
  };
  const looks = STOPS.map((s) => {
    const m = MOODS[s.view.mood];
    return { sky: new THREE.Color(m.sky), sun: new THREE.Color(m.sun), dir: sunFor(m), amb: m.amb, haze: m.mist, ...s.view };
  });

  const LAST = STOPS.length - 1;
  let W = 1, Hh = 1, target = 0, s = 0, raf = 0, active = true, prev = 0, first = true, lastFi = 0, slow = 16;
  const at = new THREE.Vector3(), ahead = new THREE.Vector3(), look = new THREE.Vector3(), v = new THREE.Vector3();
  const heading = new THREE.Quaternion(), mtx = new THREE.Matrix4();
  const centre = new THREE.Vector3(wx(77.35), 0, wz(12.0));

  const along = (f: number, out: THREE.Vector3) => {
    const i = Math.max(0, Math.min(n - 1.001, f)), k = Math.floor(i);
    return out.lerpVectors(P[k], P[k + 1], i - k);
  };

  function draw(now: number) {
    raf = active ? requestAnimationFrame(draw) : 0;
    // Trade sharpness for smoothness on slower devices
    if (prev && now - prev < 250) slow = slow * 0.96 + (now - prev) * 0.04;
    if (slow > 24 && ratio > 1) {
      ratio = Math.max(1, ratio - 0.25);
      slow = 16;
      renderer.setPixelRatio(ratio);
      handle.resize();
    }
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
    let dist = lerp(a.dist, b.dist, e) + Math.sin(Math.PI * f) * Math.min(26, plan.legs[i].km * 0.055);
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
    uni.uMist.value = lerp(a.haze, b.haze, e);
    if (detail && uni.uDet.value < 1) uni.uDet.value = Math.min(1, uni.uDet.value + dt * 1.6);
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
    car.position.y += ru.uR.value * 2.6;
    car.scale.setScalar(dist * lerp(0.0205, 0.0115, over));
    v.subVectors(camera.position, car.position).setLength(ru.uR.value * 15);
    car.position.add(v); // in front of the road ribbon, same place on screen
    spin((fi - lastFi) * 0.35);
    lastFi = fi;
    renderer.render(scene, camera);

    // Place labels, nearest first, hiding any that would collide
    const near = Math.round(s);
    const boxes: number[][] = [];
    const order = pins.map((_, k) => k).sort((x, y) =>
      over > 0.5 ? STOPS[y].rank - STOPS[x].rank : Math.abs(x - near) - Math.abs(y - near));
    for (const k of order) {
      const el = pins[k];
      v.copy(P[STOP_INDEX[k]]);
      v.y += dist * (k === near && over < 0.5 ? 0.056 : over > 0.5 ? 0.022 : 0.012);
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
    opts.onFrame(readout(plan, s));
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
      textures.forEach((t) => t.dispose());
      env.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // free it now, since switching plans opens another
    },
  };
  handle.resize();
  raf = requestAnimationFrame((t) => {
    draw(t);
    opts.onReady();
  });
  return handle;
}
