// Bakes satellite imagery and hill shading into the two pictures behind the map:
//   base.webp   the whole south
//   strip.webp  a sharper strip covering every stop, with soft edges
// Imagery: Sentinel-2 cloudless 2016 by EOX (CC BY 4.0), colour graded. Elevation: AWS terrain tiles.
//
// node scripts/bake-map.mjs [route.json from OSRM]
import fs from "node:fs";
import sharp from "sharp";

const OUT = "public/map/";
const LEVELS = {
  base: { w: 71.6, e: 84, s: 5.7, n: 18.6, z: 8, tw: 2232, th: 2322, erode: 1 },
  strip: { w: 75.4, e: 78.2, s: 7.7, n: 12.9, z: 10, tw: 1792, th: 3328, erode: 3 },
};
const RELIEF = 4.5; // steeper than life, so the hills read from above
const SUN = [-0.5, 0.5, 0.707]; // north-west, as on most maps
const DEEP = [17, 71, 90], SHALLOW = [58, 128, 134]; // DEEP matches the page behind the map
const T = 256;

async function pool(items, n, fn) {
  const q = [...items];
  await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); }));
}
async function get(url) {
  for (let t = 0; ; t++) {
    const r = await fetch(url).catch(() => null);
    if (r?.ok) return Buffer.from(await r.arrayBuffer());
    if (t === 5) throw new Error(`${url}: ${r?.status}`);
    await new Promise((f) => setTimeout(f, 1500 * (t + 1)));
  }
}

/** Stitch web-mercator tiles for a box and return a bilinear sampler. */
async function mosaic(B, url, ch, decode) {
  const N = 2 ** B.z * T;
  const X = (lon) => ((lon + 180) / 360) * N;
  const Y = (lat) => { const r = (lat * Math.PI) / 180; return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * N; };
  const x0 = Math.floor(X(B.w) / T), x1 = Math.floor(X(B.e) / T), y0 = Math.floor(Y(B.n) / T), y1 = Math.floor(Y(B.s) / T);
  const W = (x1 - x0 + 1) * T, H = (y1 - y0 + 1) * T, D = new Float32Array(W * H * ch);
  const tiles = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles.push([x, y]);
  await pool(tiles, 6, async ([x, y]) => {
    const { data, info } = await sharp(await get(url(B.z, x, y))).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
    for (let j = 0; j < T; j++) for (let i = 0; i < T; i++)
      decode(data, (j * T + i) * info.channels, D, (((y - y0) * T + j) * W + (x - x0) * T + i) * ch);
  });
  const at = (lon, lat, c = 0) => {
    const x = X(lon) - x0 * T - 0.5, y = Y(lat) - y0 * T - 0.5;
    const i = Math.max(0, Math.min(W - 2, Math.floor(x))), j = Math.max(0, Math.min(H - 2, Math.floor(y)));
    const u = Math.min(1, Math.max(0, x - i)), v = Math.min(1, Math.max(0, y - j)), a = (j * W + i) * ch + c, b = a + W * ch;
    return (D[a] * (1 - u) + D[a + ch] * u) * (1 - v) + (D[b] * (1 - u) + D[b + ch] * u) * v;
  };
  return { at, D, W, H };
}

/** Open sea only. Lagoons and paddy below sea level stay land, so the imagery shows them. */
function openSea(E, W, H, r) {
  const low = (i) => E[i] <= 0.01;
  const grow = (src, n) => { // n steps of 4-neighbour dilation
    let a = src;
    for (let s = 0; s < n; s++) {
      const b = Uint8Array.from(a);
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!a[i] && (a[i - 1] || a[i + 1] || a[i - W] || a[i + W])) b[i] = 1; }
      a = b;
    }
    return a;
  };
  const land = new Uint8Array(W * H);
  for (let i = 0; i < land.length; i++) land[i] = low(i) ? 0 : 1;
  const fat = grow(land, r), sea = new Uint8Array(W * H), st = [];
  for (let y = 0; y < H; y++) for (const x of [0, W - 1]) st.push(y * W + x);
  for (let x = 0; x < W; x++) st.push((H - 1) * W + x);
  while (st.length) {
    const i = st.pop();
    if (sea[i] || fat[i]) continue;
    sea[i] = 1;
    const x = i % W;
    if (x) st.push(i - 1);
    if (x < W - 1) st.push(i + 1);
    if (i >= W) st.push(i - W);
    if (i < W * (H - 1)) st.push(i + W);
  }
  const out = grow(sea, r + 1);
  for (let i = 0; i < out.length; i++) if (!low(i)) out[i] = 0;
  return out;
}

const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
/** Remove blue haze, lift the forests and add a little colour back. */
function grade(r, g, b) {
  const f = (v, h, k) => Math.pow(Math.max(0, v - h) / (255 - h), 0.74) * 255 * k;
  r = f(r, 10, 1.03); g = f(g, 14, 1.0); b = f(b, 26, 0.93);
  const l = 0.3 * r + 0.59 * g + 0.11 * b, s = 1.12;
  return [l + (r - l) * s, l + (g - l) * s, l + (b - l) * s];
}

fs.mkdirSync(OUT, { recursive: true });
const elevation = {};
for (const [name, B] of Object.entries(LEVELS)) {
  const el = await mosaic(B, (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`, 1,
    (d, k, D, o) => { D[o] = d[k] * 256 + d[k + 1] + d[k + 2] / 256 - 32768; });
  elevation[name] = el;
  const sea = openSea(el.D, el.W, el.H, B.erode);
  const h = Float32Array.from(el.D, (v, i) => (sea[i] ? 0 : Math.max(1.5, v)));
  el.D.set(h);
  const img = await mosaic(B, (z, x, y) => `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/${z}/${y}/${x}.jpg`, 3,
    (d, k, D, o) => { D[o] = d[k]; D[o + 1] = d[k + 1]; D[o + 2] = d[k + 2]; });
  const { tw, th } = B, land = Buffer.alloc(tw * th), rgba = Buffer.alloc(tw * th * 4);
  const dx = (B.e - B.w) / tw, dy = (B.n - B.s) / th;
  const lonAt = (i) => B.w + (i + 0.5) * dx, latAt = (j) => B.n - (j + 0.5) * dy;
  for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) land[j * tw + i] = el.at(lonAt(i), latAt(j)) < 0.4 ? 0 : 255;
  // Shallow water: a blurred copy of the land spills into the sea
  const one = { raw: { width: tw, height: th, channels: 1 } };
  const blur = (deg) => sharp(land, one).blur(deg / dy).toColourspace("b-w").raw().toBuffer();
  const [shelf, edge] = [await blur(0.11), await sharp(land, one).blur(1).toColourspace("b-w").raw().toBuffer()];
  for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) {
    const lon = lonAt(i), lat = latAt(j), k = j * tw + i;
    const gx = (el.at(lon + dx, lat) - el.at(lon - dx, lat)) / (2 * dx * 111320 * Math.cos((lat * Math.PI) / 180));
    const gy = (el.at(lon, lat + dy) - el.at(lon, lat - dy)) / (2 * dy * 110570);
    const nx = -gx * RELIEF, ny = -gy * RELIEF, l = Math.hypot(nx, ny, 1);
    const light = 0.5 + 0.78 * Math.max(0, (nx * SUN[0] + ny * SUN[1] + SUN[2]) / l);
    const rgb = grade(img.at(lon, lat, 0), img.at(lon, lat, 1), img.at(lon, lat, 2)).map((v) => v * light);
    const near = Math.min(1, shelf[k] / 150), on = edge[k] / 255;
    for (let c = 0; c < 3; c++) rgba[k * 4 + c] = clamp((DEEP[c] + (SHALLOW[c] - DEEP[c]) * near) * (1 - on) + rgb[c] * on);
    const rim = Math.min(i, tw - 1 - i, j, th - 1 - j) / (tw * 0.07);
    rgba[k * 4 + 3] = name === "strip" ? clamp(255 * Math.min(1, rim)) : 255;
  }
  const picture = sharp(rgba, { raw: { width: tw, height: th, channels: 4 } });
  await (name === "base" ? picture.removeAlpha() : picture).webp({ quality: 80, smartSubsample: true }).toFile(`${OUT}${name}.webp`);
  console.log(name, "done");
}

// Optional: simplify an OSRM route and attach elevation
const src = process.argv[2];
if (src) {
  const hav = (a, b) => { const k = Math.PI / 180, d = Math.cos(((a[1] + b[1]) / 2) * k); return 6371 * k * Math.hypot((a[0] - b[0]) * d, a[1] - b[1]); };
  const res = JSON.parse(fs.readFileSync(src)).map((l) => {
    const step = Math.max(0.5, l.km / 260), pts = [];
    let acc = 0, last = -1e9;
    l.coords.forEach((c, i) => {
      if (i) acc += hav(l.coords[i - 1], c);
      if (acc - last >= step || i === l.coords.length - 1) {
        pts.push([+c[0].toFixed(4), +c[1].toFixed(4), Math.round(elevation.base.at(c[0], c[1]))]);
        last = acc;
      }
    });
    return { from: l.from, to: l.to, km: Math.round(l.km), h: +l.h.toFixed(2), pts };
  });
  fs.writeFileSync("src/data/route.json", JSON.stringify(res));
}
