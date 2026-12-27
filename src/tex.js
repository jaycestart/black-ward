// 손으로 그리지 않는 질감: 이어지는(타일) 잡음으로 피부·벽·바닥을 만든다
import * as THREE from 'three';

let seed = 1;
export const TQ = {n: 1024}; // 큰 무늬의 크기(휴대폰은 512)
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export const srand = s => { seed = s || 1; };

// 이어지는 값 잡음: per 칸짜리 격자를 N 픽셀로 늘린다
function layer(N, per, out, amp) {
  const g = new Float32Array(per * per);
  for (let i = 0; i < g.length; i++) g[i] = rnd();
  for (let y = 0; y < N; y++) {
    const fy = y / N * per, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty);
    const r0 = (y0 % per) * per, r1 = ((y0 + 1) % per) * per;
    for (let x = 0; x < N; x++) {
      const fx = x / N * per, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx);
      const c0 = x0 % per, c1 = (x0 + 1) % per;
      const a = g[r0 + c0] + (g[r0 + c1] - g[r0 + c0]) * sx, b = g[r1 + c0] + (g[r1 + c1] - g[r1 + c0]) * sx;
      out[y * N + x] += (a + (b - a) * sy) * amp;
    }
  }
}
export function fbm(N, per, oct = 5, gain = .5) {
  const o = new Float32Array(N * N); let a = 1, s = 0;
  for (let i = 0; i < oct; i++) { layer(N, per << i, o, a); s += a; a *= gain; }
  for (let i = 0; i < o.length; i++) o[i] /= s;
  return o;
}
// 가는 선(핏줄·금): 잡음이 .5 를 지나는 자리
export const ridge = (n, w) => n.map(v => Math.max(0, 1 - Math.abs(v - .5) / w));
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;

function toTex(N, fill, srgb = true, repeat = true) {
  const d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { const c = fill(i, i % N, (i / N) | 0); d[i * 4] = clamp(c[0]) * 255; d[i * 4 + 1] = clamp(c[1]) * 255; d[i * 4 + 2] = clamp(c[2]) * 255; d[i * 4 + 3] = c[3] === undefined ? 255 : clamp(c[3]) * 255; }
  const t = new THREE.DataTexture(d, N, N); t.needsUpdate = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
// 높이 → 법선 지도
function normalTex(N, h, k) {
  return toTex(N, (i, x, y) => {
    const l = h[y * N + (x + N - 1) % N], r = h[y * N + (x + 1) % N], u = h[((y + N - 1) % N) * N + x], d = h[((y + 1) % N) * N + x];
    let nx = (l - r) * k, ny = (u - d) * k, nz = 1; const m = Math.hypot(nx, ny, nz); nx /= m; ny /= m; nz /= m;
    return [nx * .5 + .5, ny * .5 + .5, nz * .5 + .5];
  }, false);
}
const mix = (a, b, t) => a + (b - a) * t;
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// 피부: 창백하고 멍든, 젖은 피부. 높이는 주름과 땀구멍.
export function skinSet(kind) {
  srand(kind === 'long' ? 7 : kind === 'ceil' ? 19 : 33);
  const N = 512, mott = fbm(N, 4, 5), vein = ridge(fbm(N, 6, 4, .55), .018), vein2 = ridge(fbm(N, 10, 3, .5), .012), pore = fbm(N, 64, 2, .6), wr = ridge(fbm(N, 8, 4, .5), .05), blot = fbm(N, 3, 4);
  const base = kind === 'long' ? [.43, .42, .38] : kind === 'ceil' ? [.46, .45, .44] : [.5, .47, .44];
  const bruise = kind === 'long' ? [.26, .22, .25] : [.32, .26, .30], veinC = [.26, .23, .34];
  const albedo = toTex(N, i => {
    let c = mixc(base, [base[0] * .8, base[1] * .82, base[2] * .78], mott[i]);
    c = mixc(c, bruise, clamp((blot[i] - .58) * 4) * .85);
    c = mixc(c, veinC, clamp(vein[i] * .9 + vein2[i] * .5));
    c = mixc(c, [c[0] * .9, c[1] * .9, c[2] * .9], wr[i] * .5);
    return c;
  });
  const h = new Float32Array(N * N); for (let i = 0; i < h.length; i++) h[i] = mott[i] * .4 + wr[i] * .5 - (pore[i] > .62 ? (pore[i] - .62) * 2 : 0) + vein[i] * .25;
  let lo = 1e9, hi = -1e9; for (const v of h) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  // R: 거칠기, G: 높이(빛 방향 계산용)
  const hr = toTex(N, i => [.34 + mott[i] * .25 + wr[i] * .15, (h[i] - lo) / (hi - lo), 0], false);
  return { albedo, hr };
}

// 바닥: 낡은 병원 리놀륨 타일, 얼룩과 긁힘
export function floorSet(kind = 'ward') {
  srand(kind === 'ward' ? 5 : 11); const N = TQ.n, T = 4, g = fbm(N, 4, 6), s = fbm(N, 16, 4), st = fbm(N, 3, 5), sc = ridge(fbm(N, 24, 2), .01);
  const A = kind === 'ward' ? [.62, .64, .58] : [.42, .42, .40], B = kind === 'ward' ? [.46, .52, .48] : [.36, .36, .35];
  const tileOf = (x, y) => { const tx = (x / (N / T)) | 0, ty = (y / (N / T)) | 0; return [tx, ty, (x % (N / T)) / (N / T), (y % (N / T)) / (N / T)]; };
  const h = new Float32Array(N * N);
  const albedo = toTex(N, (i, x, y) => {
    const [tx, ty, fx, fy] = tileOf(x, y), grout = Math.min(fx, fy, 1 - fx, 1 - fy) < .012;
    let c = kind === 'ward' ? ((tx + ty) % 2 ? A : B) : mixc(A, B, ((tx * 7 + ty * 3) % 5) / 5);
    c = mixc(c, [c[0] * .82, c[1] * .8, c[2] * .76], s[i]);
    const dirt = clamp((st[i] - .5) * 3); c = mixc(c, [.20, .18, .14], dirt * .65);
    c = mixc(c, [c[0] * 1.15, c[1] * 1.15, c[2] * 1.15], sc[i] * .4);
    if (grout) c = [.12, .11, .09];
    h[i] = grout ? 0 : .6 + s[i] * .08 - sc[i] * .1;
    return c;
  });
  const rough = toTex(N, (i, x, y) => { const r = .45 + clamp((st[i] - .45) * 2) * .45 + g[i] * .1; return [r, r, r]; }, false);
  return { albedo, normal: normalTex(N, h, 10), rough };
}

// 벽: 위는 벗겨진 연녹색 칠, 아래는 짙은 띠. 물 얼룩이 흘러내린다.
export function wallSet(kind = 'ward') {
  srand(kind === 'ward' ? 23 : 29); const N = TQ.n, g = fbm(N, 4, 6), peel = fbm(N, 8, 5, .55), fine = fbm(N, 48, 2), drip = new Float32Array(N * N);
  // 흘러내린 물 자국: 위에서 아래로 번지는 세로 줄
  for (let k = 0; k < 9; k++) { const x0 = (rnd() * N) | 0, w = 2 + rnd() * 10, len = (.2 + rnd() * .7) * N, y0 = rnd() * N * .3; for (let y = y0; y < y0 + len; y++) for (let x = -w; x <= w; x++) { const xx = ((x0 + x + Math.sin(y * .02) * 3) | 0 + N) % N, yy = (y | 0) % N, f = (1 - Math.abs(x) / w) * (1 - (y - y0) / len); drip[yy * N + xx] = Math.max(drip[yy * N + xx], f); } }
  const paint = kind === 'ward' ? [.56, .62, .54] : [.50, .50, .47], band = kind === 'ward' ? [.30, .36, .33] : [.28, .27, .25], plaster = [.52, .48, .42];
  const h = new Float32Array(N * N);
  const albedo = toTex(N, (i, x, y) => {
    const v = y / N, low = v > .62; let c = low ? band : paint;
    c = mixc(c, [c[0] * .8, c[1] * .8, c[2] * .78], g[i] * .8);
    const pl = !low && peel[i] > .64; if (pl) c = mixc(plaster, [.3, .27, .22], fine[i]);
    if (Math.abs(v - .62) < .006) c = [.18, .17, .15];
    c = mixc(c, [.26, .22, .15], drip[i] * .4);
    c = mixc(c, [.12, .10, .08], clamp((g[i] - .7) * 3) * .6);
    h[i] = (pl ? .3 : .7) + fine[i] * .06 - (Math.abs(v - .62) < .006 ? .4 : 0);
    return c;
  });
  const rough = toTex(N, i => { const r = .7 + g[i] * .2 - drip[i] * .25; return [r, r, r]; }, false);
  return { albedo, normal: normalTex(N, h, 14), rough };
}

// 천장: 흡음 타일 격자, 누렇게 번진 물 얼룩
export function ceilSet() {
  srand(41); const N = 512, g = fbm(N, 4, 5), p = fbm(N, 64, 2), st = fbm(N, 2, 5);
  const h = new Float32Array(N * N);
  const albedo = toTex(N, (i, x, y) => { const fx = (x % 256) / 256, fy = (y % 256) / 256, gr = Math.min(fx, fy, 1 - fx, 1 - fy) < .02; let c = gr ? [.3, .3, .28] : [.66, .64, .58]; c = mixc(c, [c[0] * .85, c[1] * .85, c[2] * .8], p[i]); c = mixc(c, [.45, .36, .2], clamp((st[i] - .55) * 3) * .7); c = mixc(c, [.2, .18, .15], clamp((g[i] - .72) * 4)); h[i] = gr ? 0 : .7 + p[i] * .2; return c; });
  return { albedo, normal: normalTex(N, h, 6), rough: null };
}

// 금속(침대 틀·사물함): 녹과 벗겨진 칠
export function metalSet(col = [.55, .58, .56]) {
  srand(53); const N = 256, g = fbm(N, 4, 5), r = fbm(N, 8, 4, .6);
  const albedo = toTex(N, i => { let c = mixc(col, [col[0] * .8, col[1] * .8, col[2] * .8], g[i]); c = mixc(c, [.35, .2, .1], clamp((r[i] - .6) * 4) * .8); return c; });
  const rough = toTex(N, i => { const v = .35 + clamp((r[i] - .55) * 3) * .5; return [v, .8, v]; }, false);
  return { albedo, rough };
}
// 천: 누렇게 바랜 병원 시트·환자복, 피 얼룩
export function clothSet(blood = .5, base = [.78, .77, .72]) {
  srand(61); const N = 512, g = fbm(N, 4, 5), w = fbm(N, 128, 1), b = fbm(N, 3, 5);
  const h = new Float32Array(N * N);
  const albedo = toTex(N, (i, x, y) => { let c = mixc(base, [base[0] * .78, base[1] * .74, base[2] * .62], g[i]); const bl = clamp((b[i] - (1 - blood * .45)) * 5); c = mixc(c, [.32, .04, .03], bl * .9); c = mixc(c, [.18, .02, .02], clamp(bl - .6)); h[i] = ((x + y) % 4 < 2 ? .5 : .55) + w[i] * .1; return c; });
  return { albedo, normal: normalTex(N, h, 3) };
}
// 투명도가 있는 얼룩(핏자국·글씨) 무늬
export function decalTex(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); srand(kind.length * 97);
  if (kind === 'blood' || kind === 'trail') {
    x.fillStyle = 'rgba(60,4,3,0.9)';
    if (kind === 'blood') { for (let i = 0; i < 40; i++) { x.beginPath(); const r = 10 + rnd() * 90 * (i ? .5 : 1); x.ellipse(256 + (rnd() - .5) * 200 * (i ? 1 : 0), 256 + (rnd() - .5) * 200 * (i ? 1 : 0), r, r * (.5 + rnd() * .5), rnd() * 3, 0, 7); x.globalAlpha = i ? .5 + rnd() * .5 : 1; x.fill(); } }
    else { for (let i = 0; i < 160; i++) { const y = i * 3.2, w = 30 + Math.sin(i * .2) * 14 + rnd() * 12; x.globalAlpha = .25 + rnd() * .5; x.fillRect(256 - w / 2 + Math.sin(i * .05) * 30 + (rnd() - .5) * 8, y, w, 4); } }
  } else if (kind === 'hand') {
    x.fillStyle = 'rgba(70,6,4,0.85)';
    const hand = (cx, cy, r) => { x.beginPath(); x.ellipse(cx, cy, 34 * r, 42 * r, 0, 0, 7); x.fill(); for (let f = 0; f < 5; f++) { const a = -2.4 + f * .42 + (f == 0 ? -.4 : 0), L = (f == 0 ? 46 : 62 + (f == 2 ? 12 : 0)) * r; x.save(); x.translate(cx + Math.cos(a) * 30 * r, cy + Math.sin(a) * 36 * r); x.rotate(a + Math.PI / 2); x.beginPath(); x.roundRect(-8 * r, -L, 16 * r, L + 6, 8 * r); x.fill(); x.fillRect(-4 * r, 0, 8 * r, 40 + rnd() * 80); x.restore(); } };
    hand(170, 300, 1.1); hand(330, 240, 1); x.globalAlpha = .6; hand(260, 400, .9);
  } else {
    // 벽 글씨
    x.fillStyle = 'rgba(55,3,2,0.92)'; x.font = 'bold 120px "Malgun Gothic", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const lines = kind.split('|'); lines.forEach((l, i) => { for (let k = 0; k < 3; k++) { x.globalAlpha = .45 + k * .2; x.fillText(l, 256 + (rnd() - .5) * 6, 256 + (i - (lines.length - 1) / 2) * 140 + (rnd() - .5) * 6); } });
    // 흘러내리는 자국
    for (let i = 0; i < 18; i++) { x.globalAlpha = .6; x.fillRect(60 + rnd() * 390, 220 + rnd() * 60, 3 + rnd() * 4, 40 + rnd() * 160); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// 손전등 빛 무늬: 가운데 밝은 원, 바깥 고리, 얼룩
export function torchCookie() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256); srand(77);
  const n = fbm(256, 6, 3);
  for (let y = 0; y < 256; y++) for (let X = 0; X < 256; X++) { const r = Math.hypot(X - 128, y - 128) / 128; let v = r > 1 ? 0 : Math.pow(1 - r, .5) * .6 * (1 - Math.pow(r, 6)) + (r < .45 ? .4 * Math.pow(1 - r / .45, 1.5) : 0) + Math.exp(-Math.pow((r - .55) / .08, 2)) * .07; v *= .85 + n[y * 256 + X] * .3; v = Math.min(1, v); const i = (y * 256 + X) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = v * 255; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// 쪽지 종이
export function paperTex(lines) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 340; const x = c.getContext('2d'); srand(lines.length * 13 + 3);
  x.fillStyle = '#d8d0b8'; x.fillRect(0, 0, 256, 340); for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(90,70,40,${rnd() * .08})`; x.beginPath(); x.arc(rnd() * 256, rnd() * 340, rnd() * 30, 0, 7); x.fill(); }
  x.fillStyle = '#2a2420'; x.font = '15px "Malgun Gothic", sans-serif'; lines.forEach((l, i) => x.fillText(l, 18, 40 + i * 22));
  x.fillStyle = 'rgba(90,10,5,.5)'; x.beginPath(); x.ellipse(200, 290, 30, 18, .4, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export { rnd };
// ---------- 새 장(수술 병동·예배당·묘실)의 무늬 ----------
// 벽돌·타일·돌: 줄눈으로 나뉜 조각. o = {nx, ny, off(어긋나게), g(줄눈 굵기), a, b(두 색), line, dirt, bump, seed, chip}
export function blockSet(o) {
  srand(o.seed || 71); const N = 512, nz = fbm(N, 4, 5), fine = fbm(N, 32, 3), st = fbm(N, 3, 4), h = new Float32Array(N * N), tone = Array.from({length: o.nx * o.ny}, () => rnd()), g = o.g ?? .03;
  const albedo = toTex(N, (i, x, y) => {
    const fy = y / N * o.ny, r = fy | 0, fx = (x / N * o.nx + (o.off && r % 2 ? .5 : 0)) % o.nx, c = fx | 0, u = fx - c, v = fy - r, w = g * (1 + (fine[i] - .5) * (o.rough || 0) * 4), e = Math.min(u * (o.ny / o.nx > 1 ? 1 : 1), 1 - u, (v), (1 - v)), line = e < w;
    let q = mixc(o.a, o.b, tone[r * o.nx + c] * .7 + nz[i] * .3); q = mixc(q, [q[0] * .7, q[1] * .7, q[2] * .7], fine[i] * (o.fine ?? .4));
    q = mixc(q, o.dirt || [.16, .14, .11], clamp((st[i] - .5) * 3) * (o.dk ?? .6)); if (line) q = mixc(o.line || [.1, .1, .09], q, .15);
    h[i] = line ? 0 : .7 + fine[i] * (o.bump ?? .1) + tone[r * o.nx + c] * (o.step ?? .06); return q; });
  const rough = toTex(N, i => { const v = (o.r ?? .75) + nz[i] * .2 + clamp((st[i] - .5) * 2) * .2 - (h[i] ? 0 : -.1); return [v, v, v]; }, false);
  return {albedo, normal: normalTex(N, h, o.k || 9), rough};
}
// 눈 덮인 마당: 눈 사이로 흙과 마른 풀이 드러난다
export function groundSet() {
  srand(83); const N = 512, a = fbm(N, 4, 6), f = fbm(N, 40, 3), h = new Float32Array(N * N);
  const albedo = toTex(N, i => { const s = clamp((a[i] - .42) * 7 + (f[i] - .5) * 1.5); h[i] = s * .5 + f[i] * .4; return mixc(mixc([.13, .11, .08], [.2, .19, .12], f[i]), [.62, .66, .72], s); });
  return {albedo, normal: normalTex(N, h, 7), rough: toTex(N, i => { const v = .75 + f[i] * .25; return [v, v, v]; }, false)};
}
// 산울타리: 엉킨 잎
export function hedgeSet() {
  srand(89); const N = 256, a = fbm(N, 26, 3, .7), b = fbm(N, 6, 3), h = new Float32Array(N * N);
  const albedo = toTex(N, i => { const k = clamp((a[i] - .3) * 2); h[i] = a[i]; return mixc([.015, .02, .012], mixc([.1, .14, .07], [.22, .2, .12], b[i]), k); });
  return {albedo, normal: normalTex(N, h, 9), rough: toTex(N, () => [.95, .95, .95], false)};
}
// 캔버스에 그린 그림을 무늬로
export function drawTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
