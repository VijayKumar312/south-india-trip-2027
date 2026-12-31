// Bakes real elevation (AWS Terrain Tiles, public) into small assets for the 3D map.
//   public/terrain/height.png  greyscale height: sqrt-encoded, 0..2700 m (used for mesh)
//   public/terrain/normal.webp RG = surface normal, B = sqrt height, sea = 0
import fs from "node:fs";
import sharp from "sharp";
const B = { w: 71.6, e: 84, s: 5.7, n: 18.6 };
const Z = 8, N = 2 ** Z, T = 256;
const px = (lon) => ((lon + 180) / 360) * N * T;
const py = (lat) => {
  const r = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * N * T;
};
const x0 = Math.floor(px(B.w) / T), x1 = Math.floor(px(B.e) / T);
const y0 = Math.floor(py(B.n) / T), y1 = Math.floor(py(B.s) / T);
const W = (x1 - x0 + 1) * T, H = (y1 - y0 + 1) * T;
const el = new Float32Array(W * H);
for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
  const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${tx}/${ty}.png`);
  if (!r.ok) throw new Error(`tile ${tx},${ty}: ${r.status}`);
  const { data, info } = await sharp(Buffer.from(await r.arrayBuffer())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
    const k = (j * T + i) * info.channels;
    el[((ty - y0) * T + j) * W + (tx - x0) * T + i] = data[k] * 256 + data[k + 1] + data[k + 2] / 256 - 32768;
  }
}
const sample = (lon, lat) => {
  const x = px(lon) - x0 * T - 0.5, y = py(lat) - y0 * T - 0.5;
  const i = Math.max(0, Math.min(W - 2, Math.floor(x))), j = Math.max(0, Math.min(H - 2, Math.floor(y)));
  const u = x - i, v = y - j, a = j * W + i;
  return (el[a] * (1 - u) + el[a + 1] * u) * (1 - v) + (el[a + W] * (1 - u) + el[a + W + 1] * u) * v;
};
const enc = (m) => (m <= 0 ? 0 : Math.max(2, Math.min(255, Math.round(Math.sqrt(m / 2700) * 255))));
// normal map, equirectangular grid
const OW = 2232, OH = 2268;
const out = Buffer.alloc(OW * OH * 3);
const dLon = (B.e - B.w) / OW, dLat = (B.n - B.s) / OH;
for (let j = 0; j < OH; j++) for (let i = 0; i < OW; i++) {
  const lon = B.w + (i + 0.5) * dLon, lat = B.n - (j + 0.5) * dLat;
  const mx = dLon * 111320 * Math.cos((lat * Math.PI) / 180), my = dLat * 110570;
  const S = (a, b) => Math.max(0, sample(a, b));
  const gx = (S(lon + dLon, lat) - S(lon - dLon, lat)) / (2 * mx);
  const gy = (S(lon, lat + dLat) - S(lon, lat - dLat)) / (2 * my);
  const ex = 5; let nx = -gx * ex, ny = -gy * ex; const l = Math.hypot(nx, ny, 1); nx /= l; ny /= l;
  const k = (j * OW + i) * 3;
  out[k] = Math.round((nx * 0.5 + 0.5) * 255); out[k + 1] = Math.round((ny * 0.5 + 0.5) * 255); out[k + 2] = enc(sample(lon, lat));
}
await sharp(out, { raw: { width: OW, height: OH, channels: 3 } }).webp({ quality: 90, smartSubsample: true }).toFile("public/terrain/normal.webp");
const GW = 561, GH = 571, g = Buffer.alloc(GW * GH);
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++)
  g[j * GW + i] = enc(sample(B.w + (i / (GW - 1)) * (B.e - B.w), B.n - (j / (GH - 1)) * (B.n - B.s)));
await sharp(g, { raw: { width: GW, height: GH, channels: 1 } }).png().toFile("public/terrain/height.png");
// Route: simplify each leg by distance, attach true elevation
const src = process.argv[2];
if (src) {
  const legs = JSON.parse(fs.readFileSync(src));
  const hav = (a, b) => { const k = Math.PI / 180, d = Math.cos(((a[1] + b[1]) / 2) * k); return 6371 * k * Math.hypot((a[0] - b[0]) * d, a[1] - b[1]); };
  const res = legs.map((l) => {
    const step = Math.max(0.5, l.km / 260), pts = []; let acc = 0, last = -1e9;
    l.coords.forEach((c, i) => {
      if (i) acc += hav(l.coords[i - 1], c);
      if (acc - last >= step || i === l.coords.length - 1) { pts.push([+c[0].toFixed(4), +c[1].toFixed(4), Math.max(0, Math.round(sample(c[0], c[1])))]); last = acc; }
    });
    return { from: l.from, to: l.to, km: Math.round(l.km), h: +l.h.toFixed(2), pts };
  });
  fs.mkdirSync("src/data", { recursive: true });
  fs.writeFileSync("src/data/route.json", JSON.stringify(res));
  for (const r of res) console.log(r.from, r.to, r.km, r.pts.length, "end", r.pts.at(-1)[2], "max", Math.max(...r.pts.map((p) => p[2])));
}
