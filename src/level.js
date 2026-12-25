// 병원 건물: 1m 칸 지도에서 벽·문·바닥·천장·가구·조명을 세운다
import * as THREE from 'three';
import {floorSet, wallSet, ceilSet, metalSet, clothSet, decalTex, paperTex, srand, rnd} from './tex.js';

export const H = 2.8;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------- 지도 ----------
function grid(w, h) { const g = []; for (let y = 0; y < h; y++) g.push(Array(w).fill('#')); return g; }
const carve = (g, x0, y0, x1, y1, c = '.') => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = c; };

export function mapF4() {
  const g = grid(44, 25), doors = [], props = [], fx = [], items = [], decals = [];
  carve(g, 1, 11, 42, 13);                                   // 복도
  const north = [[1, 7, 4, '401'], [9, 15, 12, '402'], [17, 23, 20, '403'], [25, 31, 28, '404']];
  for (const [a, b, d, n] of north) { carve(g, a, 1, b, 9); doors.push({x: d, y: 10, dir: 'z', name: n}); }
  carve(g, 33, 3, 42, 10);                                   // 간호사실(복도로 트여 있다)
  const south = [[1, 7, 4, '405'], [9, 15, 12, '406'], [17, 23, 20, '화장실']];
  for (const [a, b, d, n] of south) { carve(g, a, 15, b, 23); doors.push({x: d, y: 14, dir: 'z', name: n}); }
  carve(g, 25, 15, 33, 23); doors.push({x: 29, y: 14, dir: 'z', name: '원장실', lock: 'code'});
  carve(g, 35, 15, 42, 23); doors.push({x: 38, y: 14, dir: 'z', name: '계단', lock: 'key'});
  carve(g, 0, 12, 0, 12, 'E');                               // 서쪽 끝 멈춘 엘리베이터
  // 병실 가구: 침대 두 개씩, 커튼, 링거대
  for (const [a, b] of north) { props.push({t: 'bed', x: a + 1.6, z: 3, r: Math.PI / 2}, {t: 'bed', x: b - .6, z: 3, r: Math.PI / 2}, {t: 'cabinet', x: a + 3.5, z: 1.5, r: 0}, {t: 'iv', x: a + 1.3, z: 5.3}, {t: 'curtain', x: a + 3.7, z: 3.5, r: Math.PI / 2, l: 4}); }
  for (const [a, b] of south) if (a < 17) props.push({t: 'bed', x: a + 1.6, z: 21.5, r: Math.PI / 2}, {t: 'bed', x: b - .6, z: 21.5, r: Math.PI / 2}, {t: 'cabinet', x: a + 3.5, z: 23.3, r: Math.PI}, {t: 'chair', x: a + 4, z: 18, r: .6});
  props.push({t: 'stall', x: 18.5, z: 21}, {t: 'stall', x: 20.5, z: 21}, {t: 'stall', x: 22.5, z: 21}, {t: 'sink', x: 18, z: 15.6, r: 0}, {t: 'sink', x: 20, z: 15.6, r: 0});
  props.push({t: 'desk', x: 37, z: 8.2, r: 0, w: 6}, {t: 'chair', x: 37, z: 6.8, r: 3}, {t: 'shelf', x: 34, z: 3.6, r: 0}, {t: 'shelf', x: 36.2, z: 3.6, r: 0}, {t: 'cabinet', x: 41.5, z: 4, r: -Math.PI / 2}, {t: 'wheelchair', x: 40.5, z: 6.8, r: 2.2});
  props.push({t: 'desk', x: 29, z: 20, r: Math.PI, w: 2.6}, {t: 'chair', x: 29, z: 21.3, r: 0}, {t: 'shelf', x: 26, z: 23.4, r: Math.PI}, {t: 'shelf', x: 32, z: 23.4, r: Math.PI}, {t: 'sofa', x: 26, z: 17, r: Math.PI / 2});
  props.push({t: 'stairs', x: 39, z: 19}, {t: 'gurney', x: 8, z: 13.45, r: Math.PI / 2 + .1}, {t: 'wheelchair', x: 15, z: 11.6, r: .4}, {t: 'gurney', x: 31, z: 11.7, r: Math.PI / 2 - .1});
  // 천장 등(대부분 꺼져 있다)
  fx.push({x: 6, z: 12, on: .4, fl: 1}, {x: 14, z: 12, on: 0}, {x: 22, z: 12, on: .9, fl: .3}, {x: 30, z: 12, on: 0}, {x: 38, z: 7, on: .8, fl: .6}, {x: 2, z: 12, on: .5, fl: 1}, {x: 4, z: 5, on: .28, fl: .7}, {x: 20, z: 5, on: 0}, {x: 29, z: 19, on: 0}, {x: 39, z: 12, on: .3, fl: 1}, {x: 20, z: 19, on: .25, fl: 1});
  decals.push({k: 'blood', x: 21, z: 12.3, s: 1.6}, {k: 'trail', x: 27, z: 12, s: 1.4, r: 1.57, l: 3}, {k: '나가', wall: [8.5, 10.5, 'z+'], s: 1.6}, {k: 'hand', wall: [33.5, 14.5, 'z-'], s: 1.2}, {k: '보지 마', wall: [19.5, 23.5, 'z-'], s: 1.4}, {k: 'blood', x: 37, z: 6, s: 1.1}, {k: '뒤에', wall: [42.5, 12, 'x-'], s: 1.4});
  return {name: 'F4', g, doors, props, fx, items, decals, spawn: V(3, 0, 6.5), yaw: Math.PI, amb: 0x2a3a3a, ambI: .55};
}

export function mapB1() {
  const g = grid(48, 33), doors = [], props = [], fx = [], items = [], decals = [];
  carve(g, 40, 1, 46, 6); doors.push({x: 43, y: 7, dir: 'z', name: '계단', lock: 'jam'});
  carve(g, 2, 8, 46, 10);                 // 위 복도
  carve(g, 22, 8, 24, 29);                // 세로 복도
  carve(g, 2, 20, 46, 22);                // 아래 복도
  carve(g, 2, 1, 14, 6); doors.push({x: 8, y: 7, dir: 'z', name: '영안실'});
  carve(g, 30, 1, 38, 6); doors.push({x: 34, y: 7, dir: 'z', name: '보일러실'});
  carve(g, 2, 12, 12, 18); doors.push({x: 7, y: 11, dir: 'z', name: '탈의실'});
  carve(g, 14, 12, 20, 18); doors.push({x: 17, y: 11, dir: 'z', name: '창고'});
  carve(g, 30, 12, 44, 18); doors.push({x: 36, y: 11, dir: 'z', name: '발전기실'});
  carve(g, 2, 24, 12, 30); doors.push({x: 7, y: 23, dir: 'z', name: '세탁실'});
  carve(g, 30, 24, 44, 30); doors.push({x: 37, y: 23, dir: 'z', name: '기록실'});
  carve(g, 21, 23, 25, 30); carve(g, 22, 31, 24, 31);   // 화물 엘리베이터(문 뒤 칸)
  carve(g, 26, 26, 28, 26);  carve(g, 29, 26, 29, 26); // 기록실과 엘리베이터 사이 좁은 통로
  // 영안실: 북쪽 벽 전체가 시신 서랍
  props.push({t: 'morgue', x: 8, z: 1.05, r: 0, n: 5}, {t: 'gurney', x: 5, z: 4, r: .3}, {t: 'gurney', x: 11, z: 4.5, r: -.2, body: 1}, {t: 'sink', x: 13.8, z: 3, r: -Math.PI / 2});
  props.push({t: 'boiler', x: 33, z: 3}, {t: 'boiler', x: 36.5, z: 3}, {t: 'pipes', x: 34, z: 1.2, r: 0, l: 9});
  for (let i = 0; i < 6; i++) props.push({t: 'locker', x: 3 + i * 1, z: 12.4, r: 0, hide: 1});
  for (let i = 0; i < 4; i++) props.push({t: 'locker', x: 11.6, z: 14 + i, r: -Math.PI / 2, hide: 1});
  props.push({t: 'bench', x: 6, z: 15.5, r: 0});
  props.push({t: 'shelf', x: 15, z: 12.5, r: 0}, {t: 'shelf', x: 17.5, z: 12.5, r: 0}, {t: 'shelf', x: 19.6, z: 15, r: -Math.PI / 2}, {t: 'crates', x: 16, z: 17});
  props.push({t: 'generator', x: 38, z: 15.5}, {t: 'pipes', x: 37, z: 12.2, r: 0, l: 13}, {t: 'locker', x: 31, z: 12.4, r: 0, hide: 1}, {t: 'locker', x: 43.6, z: 17, r: -Math.PI / 2, hide: 1});
  props.push({t: 'washer', x: 3, z: 25, r: 0}, {t: 'washer', x: 4.4, z: 25, r: 0}, {t: 'washer', x: 5.8, z: 25, r: 0}, {t: 'cart', x: 9, z: 28, r: .5}, {t: 'sheets', x: 4, z: 28.5});
  props.push({t: 'shelf', x: 31, z: 24.5, r: 0}, {t: 'shelf', x: 33.2, z: 24.5, r: 0}, {t: 'shelf', x: 35.4, z: 24.5, r: 0}, {t: 'desk', x: 40, z: 28, r: Math.PI, w: 2.4}, {t: 'locker', x: 43.6, z: 26, r: -Math.PI / 2, hide: 1});
  props.push({t: 'locker', x: 21.4, z: 15, r: Math.PI / 2, hide: 1}, {t: 'locker', x: 45.6, z: 9, r: -Math.PI / 2, hide: 1}, {t: 'locker', x: 2.4, z: 21, r: Math.PI / 2, hide: 1}, {t: 'pipes', x: 24, z: 8.2, r: 0, l: 44}, {t: 'pipes', x: 24, z: 20.2, r: 0, l: 44});
  props.push({t: 'stairs', x: 43, z: 3.5, down: 1}, {t: 'wheelchair', x: 27, z: 8.55, r: 1.2}, {t: 'gurney', x: 15, z: 20.5, r: Math.PI / 2});
  // 비상등(붉은빛). 발전기를 켜면 흰 등이 모두 켜진다.
  for (const [x, z] of [[44, 9], [30, 9], [14, 9], [4, 9], [23, 15], [23, 26], [10, 21], [36, 21], [43, 3], [8, 3], [37, 15], [7, 27], [34, 4], [17, 15], [7, 15], [37, 27]]) fx.push({x, z, on: 0, red: [[44, 9], [23, 15], [10, 21], [36, 21], [23, 26], [8, 3]].some(q => q[0] == x && q[1] == z) ? .5 : 0, fl: .2});
  decals.push({k: 'trail', x: 23, z: 18, s: 1.2, r: 0, l: 5}, {k: 'blood', x: 8, z: 4.5, s: 1.4}, {k: '숨어', wall: [7, 11.5, 'z-'], s: 1.2}, {k: 'hand', wall: [33.5, 12, 'x-'], s: 1.3}, {k: '그것은|소리를|듣는다', wall: [22.5, 13, 'x+'], s: 1.5}, {k: 'blood', x: 37, z: 14, s: 1.2}, {k: 'trail', x: 12, z: 21, s: 1, r: 1.57, l: 4}, {k: 'hand', wall: [21.5, 26, 'x+'], s: 1.2});
  return {name: 'B1', g, doors, props, fx, items, decals, spawn: V(43, 0, 4.5), yaw: 0, amb: 0x301818, ambI: .5};
}

// ---------- 재질 ----------
let MAT;
function mats() {
  if (MAT) return MAT;
  const f = floorSet('ward'), fb = floorSet('base'), w = wallSet('ward'), wb = wallSet('base'), c = ceilSet(), m = metalSet(), mr = metalSet([.36, .4, .42]), cl = clothSet(.35), cb = clothSet(.8);
  const std = (o) => new THREE.MeshStandardMaterial(o);
  MAT = {
    floor: std({map: f.albedo, normalMap: f.normal, roughnessMap: f.rough, roughness: 1, normalScale: new THREE.Vector2(.6, .6)}),
    floorB: std({map: fb.albedo, normalMap: fb.normal, roughnessMap: fb.rough, roughness: 1}),
    wall: std({map: w.albedo, normalMap: w.normal, roughnessMap: w.rough, roughness: 1}),
    wallB: std({map: wb.albedo, normalMap: wb.normal, roughnessMap: wb.rough, roughness: 1}),
    ceil: std({map: c.albedo, normalMap: c.normal, roughness: .95}),
    metal: std({map: m.albedo, roughnessMap: m.rough, metalness: .7, roughness: 1}),
    steel: std({map: mr.albedo, roughnessMap: mr.rough, metalness: .75, roughness: 1}),
    paint: std({color: 0x6f7d74, roughness: .7, metalness: .1}),
    wood: std({color: 0x4a3524, roughness: .8}),
    door: std({map: w.albedo, color: 0xb8c2b0, roughness: .7, metalness: .05}),
    cloth: std({map: cl.albedo, normalMap: cl.normal, roughness: .95, side: THREE.DoubleSide}),
    clothB: std({map: cb.albedo, normalMap: cb.normal, roughness: .95, side: THREE.DoubleSide}),
    curtain: std({color: 0x7d9a8c, roughness: .9, side: THREE.DoubleSide, map: cl.albedo}),
    dark: std({color: 0x111111, roughness: .6}),
    rubber: std({color: 0x151515, roughness: .9}),
    porcelain: new THREE.MeshPhysicalMaterial({color: 0xd8d6cc, roughness: .2, clearcoat: .8}),
    glow: new THREE.MeshBasicMaterial({color: 0xffffff}),
    redGlow: new THREE.MeshBasicMaterial({color: 0xff2010}),
    tube: new THREE.MeshStandardMaterial({color: 0x222222, emissive: 0xe8f4ff, emissiveIntensity: 0}),
  };
  for (const k in MAT) { const t = MAT[k].map; if (t && t.isDataTexture) t.anisotropy = 8; }
  return MAT;
}

// ---------- 가구 ----------
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const cyl = (r, h, m, x = 0, y = 0, z = 0, seg = 10) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); o.position.set(x, y, z); o.castShadow = true; return o; };
const tubeBetween = (a, b, r, m) => { const d = b.clone().sub(a), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m); o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); o.castShadow = true; return o; };
// 구겨진 천: 판에 잔물결을 준다
function sheet(w, d, m, sag = .15, wr = .025) {
  const g = new THREE.PlaneGeometry(w, d, 24, 24); g.rotateX(-Math.PI / 2); const p = g.attributes.position; srand((w * 100 + d * 10) | 0);
  const ph = [rnd() * 6, rnd() * 6, rnd() * 6];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), ex = Math.max(0, Math.abs(x) - w / 2 + .18) / .18, ez = Math.max(0, Math.abs(z) - d / 2 + .12) / .12; p.setY(i, -(Math.max(ex, ez) ** 2) * sag + Math.sin(x * 9 + ph[0] + Math.sin(z * 5 + ph[1])) * wr + Math.sin(z * 13 + ph[2]) * wr * .5); }
  g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
}
const P = {
  bed(M) {
    const g = new THREE.Group(), L = 2.0, W = .95;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(cyl(.02, .55, M.metal, sx * W / 2, .3, sz * L / 2));
    for (const sx of [-1, 1]) g.add(tubeBetween(V(sx * W / 2, .55, -L / 2), V(sx * W / 2, .55, L / 2), .02, M.metal));
    for (const sz of [-1, 1]) { g.add(tubeBetween(V(-W / 2, .55, sz * L / 2), V(W / 2, .55, sz * L / 2), .02, M.metal)); const h = sz < 0 ? 1.05 : .85; g.add(tubeBetween(V(-W / 2, .55, sz * L / 2), V(-W / 2, h, sz * L / 2), .02, M.metal), tubeBetween(V(W / 2, .55, sz * L / 2), V(W / 2, h, sz * L / 2), .02, M.metal), tubeBetween(V(-W / 2, h, sz * L / 2), V(W / 2, h, sz * L / 2), .02, M.metal)); for (let i = 1; i < 6; i++) g.add(tubeBetween(V(-W / 2 + i * W / 6, .55, sz * L / 2), V(-W / 2 + i * W / 6, h, sz * L / 2), .008, M.metal)); }
    g.add(box(W - .06, .14, L - .1, M.clothB, 0, .63, 0));
    const s = sheet(W + .25, L - .2, M.cloth, .3, .03); s.position.set(0, .71, .05); g.add(s);
    const pil = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 8), M.cloth); pil.scale.set(1, .25, .55); pil.position.set(0, .74, -L / 2 + .32); pil.castShadow = true; g.add(pil);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const wh = cyl(.04, .03, M.rubber, sx * W / 2, .05, sz * L / 2); wh.rotation.z = Math.PI / 2; g.add(wh); }
    return {g, w: W + .1, d: L + .05};
  },
  gurney(M, o) { const r = P.bed(M); r.g.scale.set(.75, .95, 1); if (o.body) { const b = sheet(.6, 1.7, M.cloth, .1, .02); b.position.y = .75; r.g.add(b); const bump = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), M.cloth); bump.scale.set(1, .5, 3.6); bump.position.set(0, .74, .05); r.g.add(bump); const hd = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8), M.cloth); hd.position.set(0, .8, -.75); r.g.add(hd); } return {g: r.g, w: .8, d: 2}; },
  cabinet(M) { const g = new THREE.Group(); g.add(box(.5, .8, .45, M.paint, 0, .4, 0)); g.add(box(.44, .02, .02, M.steel, 0, .62, .23)); g.add(box(.44, .3, .02, M.dark, 0, .25, .23)); return {g, w: .5, d: .45}; },
  iv(M) { const g = new THREE.Group(); g.add(cyl(.012, 1.9, M.steel, 0, .95, 0)); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; g.add(tubeBetween(V(0, .06, 0), V(Math.cos(a) * .28, .03, Math.sin(a) * .28), .01, M.steel)); } g.add(tubeBetween(V(-.15, 1.85, 0), V(.15, 1.85, 0), .008, M.steel)); const bag = new THREE.Mesh(new THREE.BoxGeometry(.12, .2, .03), new THREE.MeshPhysicalMaterial({color: 0x5a1a14, roughness: .15, transmission: .2, transparent: true, opacity: .85})); bag.position.set(.12, 1.72, 0); g.add(bag); return {g, w: .3, d: .3}; },
  curtain(M, o) { const L = o.l || 3, gg = new THREE.PlaneGeometry(L, 2.1, 60, 6), p = gg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(x * 14) * .06 + Math.sin(x * 3.1) * .1 * (1 - (y + 1.05) / 2.1)); } gg.computeVertexNormals(); const m = new THREE.Mesh(gg, M.curtain); m.position.y = 1.2; m.castShadow = true; const g = new THREE.Group(); g.add(m); g.add(tubeBetween(V(-L / 2, 2.3, 0), V(L / 2, 2.3, 0), .012, M.steel)); return {g, w: 0, d: 0}; },
  chair(M) { const g = new THREE.Group(); g.add(box(.45, .05, .45, M.wood, 0, .45, 0), box(.45, .45, .04, M.wood, 0, .7, -.21)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(cyl(.015, .45, M.metal, sx * .2, .22, sz * .2)); return {g, w: .45, d: .45}; },
  desk(M, o) { const W = o.w || 2, g = new THREE.Group(); g.add(box(W, .06, .8, M.wood, 0, .76, 0), box(W, .7, .04, M.wood, 0, .4, .38), box(.04, .73, .78, M.wood, -W / 2 + .02, .37, 0), box(.04, .73, .78, M.wood, W / 2 - .02, .37, 0)); for (let i = 0; i < 8; i++) { const pp = box(.21, .002, .3, new THREE.MeshStandardMaterial({color: 0x8a857a, roughness: .95}), (rnd() - .5) * (W - .4), .795 + i * .002, (rnd() - .5) * .4); pp.rotation.y = rnd() * 2; g.add(pp); } const mon = box(.5, .36, .06, M.dark, -W * .25, 1.0, .1); g.add(mon, box(.08, .15, .08, M.dark, -W * .25, .85, .12)); return {g, w: W, d: .8}; },
  shelf(M) { const g = new THREE.Group(); for (const sx of [-1, 1]) g.add(box(.03, 2, .4, M.metal, sx * .9, 1, 0)); for (let i = 0; i < 5; i++) { g.add(box(1.8, .02, .4, M.metal, 0, .1 + i * .45, 0)); for (let k = 0; k < 4; k++) if (rnd() < .7) { const b = box(.2 + rnd() * .2, .15 + rnd() * .2, .3, rnd() < .5 ? M.paint : new THREE.MeshStandardMaterial({color: 0x8b7d62, roughness: .9}), -.7 + k * .45, .1 + i * .45 + .1, 0); b.position.y += b.geometry.parameters.height / 2 - .08; g.add(b); } } return {g, w: 1.85, d: .42}; },
  sofa(M) { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({color: 0x3b2a24, roughness: .85}); g.add(box(1.8, .4, .8, m, 0, .3, 0), box(1.8, .5, .2, m, 0, .7, -.32), box(.2, .3, .8, m, -.9, .55, 0), box(.2, .3, .8, m, .9, .55, 0)); return {g, w: 2, d: .85}; },
  wheelchair(M) { const g = new THREE.Group(); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.3, .018, 6, 24), M.rubber); w.position.set(s * .3, .3, 0); w.rotation.y = Math.PI / 2; g.add(w); const r2 = new THREE.Mesh(new THREE.TorusGeometry(.27, .006, 4, 20), M.steel); r2.position.copy(w.position).x += s * .02; r2.rotation.y = Math.PI / 2; g.add(r2); g.add(tubeBetween(V(s * .25, .5, -.2), V(s * .25, .5, .25), .012, M.steel), tubeBetween(V(s * .25, .5, -.2), V(s * .25, 1.0, -.25), .012, M.steel), tubeBetween(V(s * .25, .5, .25), V(s * .2, .12, .38), .01, M.steel)); g.add(cyl(.06, .03, M.rubber, s * .2, .06, .38)); } g.add(sheet(.48, .45, new THREE.MeshStandardMaterial({color: 0x1c1c1c, roughness: .7, side: THREE.DoubleSide}), .03, .005).translateY(.5)); const back = box(.48, .45, .02, new THREE.MeshStandardMaterial({color: 0x1c1c1c, roughness: .7}), 0, .78, -.22); back.rotation.x = -.12; g.add(back); return {g, w: .7, d: .8}; },
  stall(M) { const g = new THREE.Group(); g.add(box(.04, 2, 1.6, M.paint, -1, 1.05, 0), box(1.9, 2, .04, M.paint, 0, 1.05, -.8)); const t = new THREE.Mesh(new THREE.CylinderGeometry(.2, .16, .4, 14), M.porcelain); t.position.set(0, .2, .45); g.add(t, box(.38, .4, .18, M.porcelain, 0, .55, .75)); return {g, w: 0, d: 0}; },
  sink(M) { const g = new THREE.Group(); g.add(box(.55, .15, .42, M.porcelain, 0, .85, .2), cyl(.03, .6, M.porcelain, 0, .5, .15), box(.5, .7, .02, new THREE.MeshPhysicalMaterial({color: 0x30383a, roughness: .05, metalness: .9}), 0, 1.5, .02)); return {g, w: .55, d: .45}; },
  stairs(M, o) { const g = new THREE.Group(); for (let i = 0; i < 8; i++) g.add(box(2, .18, .3, M.steel, 0, o.down ? -i * .18 : i * .18 + .09, -1.2 + i * .3)); g.add(box(.05, 1, 2.6, M.steel, -1, o.down ? -.2 : 1.1, 0)); return {g, w: 0, d: 0}; },
  morgue(M, o) { const g = new THREE.Group(), n = o.n || 5; g.userData.drawers = []; for (let c = 0; c < n * 2; c++) for (let r = 0; r < 3; r++) { const x = (c - n + .5) * .65, y = .45 + r * .72, d = new THREE.Group(); d.position.set(x, y, 0); const f = box(.6, .62, .05, M.steel, 0, 0, .025); d.add(f, box(.2, .03, .04, M.metal, 0, .2, .07)); g.add(d); g.userData.drawers.push(d); } g.add(box(n * 1.3 + .1, .05, .1, M.steel, 0, 2.6, 0)); return {g, w: n * 1.3, d: .2}; },
  boiler(M) { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, 2.2, 20), M.metal); t.position.y = 1.1; t.castShadow = t.receiveShadow = true; g.add(t); g.add(cyl(.12, 1, M.steel, .4, 2.5, 0)); for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.82, .03, 6, 24), M.steel); r.rotation.x = Math.PI / 2; r.position.y = .4 + i * .7; g.add(r); } const gauge = cyl(.08, .04, M.porcelain, 0, 1.5, .82); gauge.rotation.x = Math.PI / 2; g.add(gauge); return {g, w: 1.7, d: 1.7}; },
  pipes(M, o) { const g = new THREE.Group(), L = o.l || 6; for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.05 + i * .03, .05 + i * .03, L, 10), i == 1 ? M.metal : M.steel); p.rotation.z = Math.PI / 2; p.position.set(0, 2.45 - i * .14, i * .1); g.add(p); } return {g, w: 0, d: 0}; },
  locker(M) { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({color: 0x46524e, roughness: .55, metalness: .5}); g.add(box(.8, 1.95, .55, m, 0, .975, 0)); const door = new THREE.Group(); door.position.set(-.38, 0, .28); const dm = box(.76, 1.85, .025, m, .38, .975, 0); door.add(dm); for (let i = 0; i < 6; i++) door.add(box(.4, .02, .03, M.dark, .38, 1.6 + i * .04, .005)); door.add(box(.03, .15, .04, M.steel, .7, 1, .02)); g.add(door); g.userData.door = door; return {g, w: .8, d: .56}; },
  bench(M) { const g = new THREE.Group(); g.add(box(2.2, .05, .35, M.wood, 0, .45, 0)); for (const s of [-1, 1]) g.add(box(.05, .45, .3, M.metal, s * .95, .22, 0)); return {g, w: 2.2, d: .35}; },
  crates(M) { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({color: 0x6a5434, roughness: .9}); g.add(box(.8, .6, .8, m, 0, .3, 0), box(.7, .5, .7, m, .1, .85, .05), box(.6, .5, .6, m, -.9, .25, .2)); return {g, w: 1.8, d: 1}; },
  generator(M) { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({color: 0x5b6b3a, roughness: .6, metalness: .4}); g.add(box(3, 1.4, 1.4, m, 0, .7, 0), box(3.2, .1, 1.6, M.steel, 0, .05, 0), cyl(.14, .8, M.steel, 1.1, 1.8, 0)); const panel = box(1.2, .9, .1, M.dark, -.6, 1.0, .72); g.add(panel); g.userData.slots = [0, 1, 2].map(i => { const s = box(.16, .3, .08, M.steel, -1 + i * .3, 1.0, .8); g.add(s); return s; }); const lev = new THREE.Group(); lev.position.set(.4, 1.0, .8); lev.add(box(.05, .4, .05, M.redGlow, 0, .2, 0)); g.add(lev); g.userData.lever = lev; return {g, w: 3.2, d: 1.6}; },
  washer(M) { const g = new THREE.Group(); g.add(box(1.2, 1.2, 1, M.porcelain, 0, .6, 0)); const d = new THREE.Mesh(new THREE.TorusGeometry(.3, .05, 8, 20), M.steel); d.position.set(0, .65, .52); g.add(d, cyl(.27, .02, new THREE.MeshPhysicalMaterial({color: 0x1a2224, roughness: .05, metalness: .5}), 0, .65, .5).rotateX(Math.PI / 2)); return {g, w: 1.25, d: 1}; },
  cart(M) { const g = new THREE.Group(); g.add(box(.6, .7, 1, new THREE.MeshStandardMaterial({color: 0x9a9a8a, roughness: .8}), 0, .55, 0)); const s = sheet(.6, 1, M.clothB, .05, .06); s.position.y = .92; g.add(s); return {g, w: .65, d: 1}; },
  sheets(M) { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const s = sheet(1.4, 1, i ? M.cloth : M.clothB, .3, .05); s.position.set(i * .3, .05 + i * .06, i * .2); s.rotation.y = i; g.add(s); } return {g, w: 0, d: 0}; },
};

// ---------- 세우기 ----------
export function buildLevel(def) {
  const M = mats(), root = new THREE.Group(), B = def.name === 'B1', {g} = def, GW = g[0].length, GH = g.length;
  srand(B ? 202 : 101);
  const wall = (x, y) => x < 0 || y < 0 || x >= GW || y >= GH || g[y][x] === '#' || g[y][x] === 'E';
  const doorAt = {}; for (const d of def.doors) { g[d.y][d.x] = 'D'; doorAt[d.x + ',' + d.y] = d; }
  // 벽: 빈칸에 닿은 면만 만든다. 무늬는 실제 길이(m)에 맞춘다.
  const pos = [], nor = [], uv = [], idx = [];
  const quad = (a, b, c, d, n, u0, u1, v0, v1) => { const i = pos.length / 3; pos.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) nor.push(...n); uv.push(u0, v0, u1, v0, u1, v1, u0, v1); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const vv = y => 1 - y / H;
  const face = (x, y, dir, y0 = 0, y1 = H) => {
    const [nx, nz] = dir; let a, b;
    if (nz === 1) { a = [x, y + 1]; b = [x + 1, y + 1]; } else if (nz === -1) { a = [x + 1, y]; b = [x, y]; } else if (nx === 1) { a = [x + 1, y + 1]; b = [x + 1, y]; } else { a = [x, y]; b = [x, y + 1]; }
    const u0 = (nz ? (nz === 1 ? x : -x - 1) : (nx === 1 ? -y - 1 : y)) / 2.2, u1 = u0 + 1 / 2.2;
    quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [nx, 0, nz], u0, u1, vv(y0), vv(y1));
  };
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    if (!wall(x, y)) continue;
    for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + d[0], ny = y + d[1]; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH || wall(nx, ny)) continue; face(x, y, d); }
  }
  // 문틀 위 상인방
  for (const d of def.doors) { const {x, y} = d; for (const s of [1, -1]) face(x, y + (s < 0 ? 0 : 0), [0, s], 2.15, H); quad([x, 2.15, y], [x + 1, 2.15, y], [x + 1, 2.15, y + 1], [x, 2.15, y + 1], [0, -1, 0], 0, .5, 0, .5); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); wg.setIndex(idx);
  const walls = new THREE.Mesh(wg, B ? M.wallB : M.wall); walls.receiveShadow = true; walls.castShadow = true; root.add(walls);
  // 바닥·천장
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(GW, GH), B ? M.floorB : M.floor); fl.rotation.x = -Math.PI / 2; fl.position.set(GW / 2, 0, GH / 2); fl.receiveShadow = true; fl.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (i % 2 ? GH : GW) / 2; }); root.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(GW, GH), M.ceil); ce.rotation.x = Math.PI / 2; ce.position.set(GW / 2, H, GH / 2); ce.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (i % 2 ? GH : GW) / 1.2; }); ce.receiveShadow = true; root.add(ce);
  // 문
  const doors = [];
  for (const d of def.doors) {
    const pivot = new THREE.Group(), slab = new THREE.Group(); pivot.position.set(d.x + .04, 0, d.y + .5); pivot.add(slab);
    const dm = box(.92, 2.1, .05, M.door, .46, 1.05, 0); slab.add(dm, box(.12, .03, .05, M.steel, .82, 1.0, .05), box(.12, .03, .05, M.steel, .82, 1.0, -.05));
    if (d.name && !/계단|원장/.test(d.name) && d.y !== 7 || /영안|보일|탈의|발전|세탁|기록|창고/.test(d.name)) { const win = box(.3, .4, .052, new THREE.MeshPhysicalMaterial({color: 0x101414, roughness: .1, metalness: .3}), .46, 1.55, 0); slab.add(win); }
    if (d.lock === 'code') { const kp = box(.12, .18, .03, M.dark, 1.1, 1.25, -.52); const led = box(.02, .02, .01, M.redGlow, 1.1, 1.36, -.537); root.add(kp, led); d.led = led; kp.position.set(d.x + 1.1, 1.25, d.y - .03); led.position.set(d.x + 1.1, 1.36, d.y - .05); }
    // 문틀
    root.add(box(.06, 2.15, 1, M.steel, d.x + .03, 1.075, d.y + .5), box(.06, 2.15, 1, M.steel, d.x + .97, 1.075, d.y + .5));
    pivot.rotation.y = -Math.PI / 2; // 닫힌 상태: x 방향으로 막는다
    root.add(pivot); doors.push({...d, pivot, ang: 0, want: 0, open: false, cx: d.x + .5, cz: d.y + .5});
  }
  // 문은 z 방향 벽에 있으므로 판이 x축을 따라 놓여야 한다 → 회전 0 이 닫힘
  for (const d of doors) { d.pivot.position.set(d.x + .04, 0, d.y + .5); d.base = 0; d.pivot.rotation.y = 0; }
  // 가구
  const solids = [], hides = [], extra = {};
  for (const o of def.props) {
    const mk = P[o.t]; if (!mk) continue; const r = mk(M, o); r.g.position.set(o.x, 0, o.z); r.g.rotation.y = o.r || 0; root.add(r.g);
    if (r.w > 0) { const c = Math.abs(Math.cos(o.r || 0)), s = Math.abs(Math.sin(o.r || 0)), hw = (r.w * c + r.d * s) / 2, hd = (r.w * s + r.d * c) / 2; solids.push({x0: o.x - hw, x1: o.x + hw, z0: o.z - hd, z1: o.z + hd, t: o.t}); }
    if (o.hide) hides.push({g: r.g, door: r.g.userData.door, x: o.x, z: o.z, r: o.r || 0, open: 0});
    (extra[o.t] ||= []).push(r.g);
    r.g.traverse(m => { if (m.isMesh) { m.castShadow = m.castShadow && !/pipes|curtain/.test(o.t); m.receiveShadow = true; } });
  }
  // 천장 등: 형광등 틀. 켜진 것만 빛을 받는다(빛 개수는 고정, 가까운 것부터 배정)
  const fixtures = [];
  for (const f of def.fx) {
    const grp = new THREE.Group(); grp.position.set(f.x + .5, H - .04, f.z + .5);
    grp.add(box(1.3, .08, .35, M.paint, 0, 0, 0)); const tube = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1.2, 8), M.tube.clone()); tube.rotation.z = Math.PI / 2; tube.position.y = -.05; grp.add(tube);
    let red = null; if (f.red) { red = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), M.redGlow.clone()); red.position.set(.5, -.08, .2); grp.add(red); }
    root.add(grp); fixtures.push({...f, x: f.x + .5, z: f.z + .5, tube, redM: red, cur: 0, base: f.on || 0, t: rnd() * 10});
  }
  // 얼룩·글씨
  const decTex = {};
  for (const d of def.decals) {
    const t = decTex[d.k] ||= decalTex(d.k), m = new THREE.MeshStandardMaterial({map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: .3});
    const geo = new THREE.PlaneGeometry(d.s * (d.l ? 1 : 1), d.s * (d.l || 1)), q = new THREE.Mesh(geo, m);
    if (d.wall) { const [x, z, side] = d.wall; q.position.set(x, 1.3, z); q.rotation.y = {'z+': 0, 'z-': Math.PI, 'x+': Math.PI / 2, 'x-': -Math.PI / 2}[side]; const n = {'z+': [0, .012], 'z-': [0, -.012], 'x+': [.012, 0], 'x-': [-.012, 0]}[side]; q.position.x += n[0]; q.position.z += n[1]; }
    else { q.rotation.x = -Math.PI / 2; q.rotation.z = d.r || rnd() * 6; q.position.set(d.x, .006, d.z); }
    q.receiveShadow = true; root.add(q);
  }
  const L = {def, root, g, GW, GH, doors, solids, hides, fixtures, extra, M, doorAt};
  L.cell = (x, z) => { const cx = Math.floor(x), cz = Math.floor(z); return cx < 0 || cz < 0 || cx >= GW || cz >= GH ? '#' : g[cz][cx]; };
  L.door = (x, z) => doors.find(d => d.x === Math.floor(x) && d.y === Math.floor(z));
  L.blocked = (x, z) => { const c = L.cell(x, z); if (c === '#' || c === 'E') return true; if (c === 'D') { const d = L.door(x, z); if (d && d.ang < .9) return true; } return false; };
  L.passable = (cx, cz, monster) => { const c = cx < 0 || cz < 0 || cx >= GW || cz >= GH ? '#' : g[cz][cx]; if (c === '#' || c === 'E') return false; if (c === 'D') { const d = doors.find(q => q.x === cx && q.y === cz); return monster ? !d.lock || d.ang > .9 : d.ang > .9; } return true; };
  // 눈에 보이는지: 격자 위를 걸어 벽에 막히는지 본다
  L.los = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, n = Math.ceil(Math.hypot(dx, dz) / .2); for (let i = 1; i < n; i++) { const x = a.x + dx * i / n, z = a.z + dz * i / n; if (L.blocked(x, z)) return false; } return true; };
  L.update = (dt, t) => {
    for (const d of doors) { d.ang += (d.want - d.ang) * Math.min(1, dt * (d.slam ? 14 : 3.2)); d.pivot.rotation.y = -d.ang * (d.side || 1); if (Math.abs(d.want - d.ang) < .01) d.slam = false; }
    for (const h of hides) if (h.door) h.door.rotation.y = -h.open * 1.7;
  };
  return L;
}
export {P as PROPS, mats, box, sheet, paperTex};
