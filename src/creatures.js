// 괴물들: 받은 사람 몸(CC0)을 늘리고 깎고 덧붙여 전혀 다른 것으로 만든다.
// 뼈대 동작은 그대로 쓰되, 그 위에 '틀린' 움직임(경련·멈칫·꺾인 목)을 얹는다.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as skClone} from 'three/addons/utils/SkeletonUtils.js';
import {skinSet, clothSet, srand, rnd} from './tex.js';

export const LIB = {clips: {}};
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export async function loadLib() {
  const L = new GLTFLoader(), get = n => L.loadAsync(window.ASSETS?.[n] || `assets/${n}.glb`);
  const [a, m, f] = await Promise.all([get('anims'), get('male'), get('female')]);
  for (const c of a.animations) LIB.clips[c.name] = c;
  LIB.male = m.scene; LIB.female = f.scene;
}

// ---------- 피부 재질: 몸의 원래 자리(휴식 자세)에 세 방향으로 무늬를 투영 → 이음매가 없다 ----------
const SK = {};
function skinMat(kind) {
  const T = SK[kind] ||= skinSet(kind);
  const m = new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: .5, metalness: 0, clearcoat: kind === 'long' ? .9 : .55, clearcoatRoughness: .25, sheen: .25, sheenColor: new THREE.Color(.5, .25, .22), sheenRoughness: .6});
  const q0 = new URLSearchParams(location.search);
  const u = {tA: {value: T.albedo}, tH: {value: T.hr}, sc: {value: kind === 'long' ? 3.2 : 3.6}, bs: {value: +(q0.get('bs') ?? .004)}, wet: {value: 1}};
  m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rpos;attribute vec3 rnor;varying vec3 vR;varying vec3 vRN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=rpos;vRN=rnor;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tA,tH;uniform float sc,bs,wet;varying vec3 vR;varying vec3 vRN;
vec4 tri(sampler2D t,vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z+1e-5;return texture(t,p.yz)*w.x+texture(t,p.xz)*w.y+texture(t,p.xy)*w.z;}
vec3 bwPerturb(vec3 sp,vec3 sn,vec2 dH,float fd){vec3 sx=dFdx(sp),sy=dFdy(sp),r1=cross(sy,sn),r2=cross(sn,sx);float det=dot(sx,r1)*fd;vec3 g=sign(det)*(dH.x*r1+dH.y*r2);return normalize(abs(det)*sn-g);}`)
      .replace('#include <map_fragment>', 'vec3 rn=normalize(vRN);vec4 tA0=tri(tA,vR*sc,rn);diffuseColor.rgb*=tA0.rgb;vec4 tH0=tri(tH,vR*sc*2.3,rn);vec4 tH1=tri(tH,vR*sc*.7,rn);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n{float cvk=smoothstep(.06,.5,dot(vColor.rgb,vec3(.333)));material.clearcoat*=cvk;material.specularColor*=cvk;material.specularF90*=cvk;material.sheenColor*=cvk;}')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness*(.55+tH0.r*.9)*mix(1.,.6,wet);')
      .replace('#include <normal_fragment_maps>', '{float h=tH0.g*.25+tH1.g*.75;normal=bwPerturb(-vViewPosition,normal,vec2(dFdx(h),dFdy(h))*bs,faceDirection);}');
  };
  m.customProgramCacheKey = () => 'skin';
  return m;
}

// ---------- 몸 고쳐 만들기 ----------
// 1) 두 덩이를 하나로 합치고 2) 잘게 나눈 뒤 3) 뼈를 늘리고 4) 법선 방향으로 깎는다
function weldMerge(meshes) {
  const key = new Map(), P = [], SI = [], SW = [], T = [];
  for (const m of meshes) {
    const g = m.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ix = g.index.array, v = V(), map = new Int32Array(p.count);
    m.updateMatrixWorld(true);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld);
      const k = (v.x * 2e4 | 0) + ',' + (v.y * 2e4 | 0) + ',' + (v.z * 2e4 | 0);
      let id = key.get(k);
      if (id === undefined) { id = P.length; key.set(k, id); P.push(v.clone()); const w = {}; for (let j = 0; j < 4; j++) { const q = sw.getComponent(i, j); if (q > 0) w[si.getComponent(i, j)] = (w[si.getComponent(i, j)] || 0) + q; } SW.push(w); }
      map[i] = id;
    }
    for (let i = 0; i < ix.length; i++) T.push(map[ix[i]]);
  }
  return {P, W: SW, T};
}
function subdivide(M) {
  const {P, W, T} = M, E = new Map(), T2 = [];
  const mid = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let id = E.get(k); if (id !== undefined) return id; id = P.length; P.push(P[a].clone().add(P[b]).multiplyScalar(.5)); const w = {}; for (const s of [W[a], W[b]]) for (const j in s) w[j] = (w[j] || 0) + s[j] * .5; W.push(w); E.set(k, id); return id; };
  for (let i = 0; i < T.length; i += 3) { const a = T[i], b = T[i + 1], c = T[i + 2], ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); T2.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca); }
  M.T = T2;
  // 각진 면을 부드럽게(타우빈: 줄어들지 않게 밀고 당긴다)
  const N = P.map(() => new Set()); for (let i = 0; i < T2.length; i += 3) { const a = T2[i], b = T2[i + 1], c = T2[i + 2]; N[a].add(b).add(c); N[b].add(a).add(c); N[c].add(a).add(b); }
  M.N = N;
  for (let it = 0; it < 4; it++) for (const lam of [.5, -.53]) { const Q = P.map((p, i) => { const t = V(); for (const j of N[i]) t.add(P[j]); return p.clone().lerp(t.divideScalar(N[i].size || 1), lam); }); for (let i = 0; i < P.length; i++) P[i].copy(Q[i]); }
}
// 일부(머리)만 더 잘게: 경계 삼각형은 2~3조각으로 나눠 틈이 생기지 않게 한다
function refine(M, inR) {
  const {P, W, T} = M, E = new Map(), key = (a, b) => a < b ? a * 1e7 + b : b * 1e7 + a, mark = new Set(), T2 = [], fresh = new Set();
  const mid = (a, b) => { const k = key(a, b); let id = E.get(k); if (id !== undefined) return id; id = P.length; P.push(P[a].clone().add(P[b]).multiplyScalar(.5)); const w = {}; for (const s of [W[a], W[b]]) for (const j in s) w[j] = (w[j] || 0) + s[j] * .5; W.push(w); E.set(k, id); fresh.add(id); return id; };
  for (let i = 0; i < T.length; i += 3) { const a = T[i], b = T[i + 1], c = T[i + 2]; if (inR(a) && inR(b) && inR(c)) { mark.add(key(a, b)); mark.add(key(b, c)); mark.add(key(c, a)); fresh.add(a); fresh.add(b); fresh.add(c); } }
  for (let i = 0; i < T.length; i += 3) {
    let v = [T[i], T[i + 1], T[i + 2]]; const m = [mark.has(key(v[0], v[1])), mark.has(key(v[1], v[2])), mark.has(key(v[2], v[0]))], n = m[0] + m[1] + m[2];
    if (n === 0) { T2.push(...v); continue; }
    if (n === 3) { const [a, b, c] = v, ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); T2.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca); continue; }
    // 돌려서 표시된 변이 앞에 오게
    let r = 0; if (n === 1) r = m.indexOf(true); else r = (m.indexOf(false) + 1) % 3;
    v = [v[r], v[(r + 1) % 3], v[(r + 2) % 3]]; const [a, b, c] = v;
    if (n === 1) { const ab = mid(a, b); T2.push(a, ab, c, ab, b, c); }
    else { const ab = mid(a, b), bc = mid(b, c); T2.push(ab, b, bc, a, ab, bc, a, bc, c); }
  }
  M.T = T2; const N = P.map(() => new Set()); for (let i = 0; i < T2.length; i += 3) { const a = T2[i], b = T2[i + 1], c = T2[i + 2]; N[a].add(b).add(c); N[b].add(a).add(c); N[c].add(a).add(b); } M.N = N;
  for (let it = 0; it < 3; it++) for (const lam of [.5, -.53]) { const Q = new Map(); for (const i of fresh) { const t = V(); for (const j of N[i]) t.add(P[j]); Q.set(i, P[i].clone().lerp(t.divideScalar(N[i].size || 1), lam)); } for (const [i, q] of Q) P[i].copy(q); }
}
function normals(P, T) {
  const O = P.map(() => V()), e = V(), f = V();
  for (let i = 0; i < T.length; i += 3) { const a = T[i], b = T[i + 1], c = T[i + 2]; e.subVectors(P[b], P[a]); f.subVectors(P[c], P[a]); e.cross(f); O[a].add(e); O[b].add(e); O[c].add(e); }
  return O.map(v => v.normalize());
}
const top4 = w => { const e = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4); const s = e.reduce((a, b) => a + b[1], 0) || 1; while (e.length < 4) e.push([0, 0]); return e.map(([j, q]) => [+j, q / s]); };

function rebuild(root, spec) {
  root.updateMatrixWorld(true);
  const bones = {}; root.traverse(o => { if (o.isBone) bones[o.name] = o; });
  const meshes = []; root.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
  const main = meshes[0], skel = main.skeleton, bi = n => skel.bones.indexOf(bones[n]);
  const M = weldMerge(meshes); for (let s = 0; s < (spec.sub ?? 1); s++) subdivide(M);
  for (let s = 0; s < (spec.headSub || 0); s++) { const hb = skel.bones.indexOf(bones.Head), nb = skel.bones.indexOf(bones.neck_01); refine(M, i => { let b = -1, bw = -1; for (const j in M.W[i]) if (M.W[i][j] > bw) { bw = M.W[i][j]; b = +j; } return b === hb || (s === 0 && b === nb); }); }
  if (!M.N) { M.N = M.P.map(() => new Set()); const T = M.T; for (let i = 0; i < T.length; i += 3) { const a = T[i], b = T[i + 1], c = T[i + 2]; M.N[a].add(b).add(c); M.N[b].add(a).add(c); M.N[c].add(a).add(b); } }
  // 손가락을 손에 붙여 한 덩어리로(친구의 장갑 낀 손)
  if (spec.mitt) for (const w of M.W) for (const j in w) { const m = /^(?:index|middle|ring|pinky|thumb).*_([lr])$/.exec(skel.bones[j].name); if (m) { const h = bi('hand_' + m[1]); w[h] = (w[h] || 0) + w[j]; delete w[j]; } }
  const {P, W, T} = M, dom = W.map(w => { let b = 0, bw = -1; for (const j in w) if (w[j] > bw) { bw = w[j]; b = j; } return skel.bones[b].name; });
  // 뼈 늘이기: 각 뼈의 이동량을 무게대로 섞어 정점을 옮긴다. 마디 사이는 길이 방향으로 이어 붙인다.
  const W0 = {}; for (const k in bones) W0[k] = bones[k].getWorldPosition(V());
  for (const k in spec.len || {}) bones[k].position.multiplyScalar(spec.len[k]);
  root.updateMatrixWorld(true);
  const W1 = {}, D = {}; for (const k in bones) { W1[k] = bones[k].getWorldPosition(V()); D[k] = W1[k].clone().sub(W0[k]); }
  const kid = {}; for (const k in bones) { const cs = bones[k].children.filter(c => c.isBone && !/leaf/.test(c.name)); const c = cs.length === 1 ? cs[0] : cs.find(c => /spine|neck_01|Head/.test(c.name)); if (c) kid[k] = c.name; }
  const t = V();
  for (let i = 0; i < P.length; i++) {
    const off = V();
    for (const j in W[i]) { const b = skel.bones[j].name, c = kid[b]; let o = D[b]; if (c) { const ab = t.subVectors(W0[c], W0[b]), l2 = ab.lengthSq(); const u = l2 > 1e-8 ? THREE.MathUtils.clamp(P[i].clone().sub(W0[b]).dot(ab) / l2, 0, 1) : 0; o = D[b].clone().lerp(D[c], u); } off.addScaledVector(o, W[i][j]); }
    P[i].add(off);
  }
  // 깎기
  let Nn = normals(P, T); const C = P.map(() => [1, 1, 1]);
  if (spec.sculpt) { for (let i = 0; i < P.length; i++) { const r = spec.sculpt(dom[i], P[i], Nn[i], W1); if (!r) continue; if (r.o) P[i].add(r.o); if (r.d) P[i].addScaledVector(Nn[i], r.d); if (r.c) C[i] = r.c; } }
  // 깎은 뒤 한 번 더 살짝 다듬고 법선을 다시 구한다
  if (spec.relax) for (let it = 0; it < spec.relax; it++) { const Q = P.map((p, i) => { const q = V(); for (const j of M.N[i]) q.add(P[j]); return p.clone().lerp(q.divideScalar(M.N[i].size || 1), .35); }); for (let i = 0; i < P.length; i++) P[i].copy(Q[i]); }
  Nn = normals(P, T);
  // 새 휴식 자세로 다시 묶는다
  skel.calculateInverses();
  const inv = main.bindMatrixInverse, n3 = new THREE.Matrix3().getNormalMatrix(inv), n = P.length;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), rp = new Float32Array(n * 3), rn = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const p = P[i].clone().applyMatrix4(inv), q = Nn[i].clone().applyMatrix3(n3).normalize();
    p.toArray(pos, i * 3); q.toArray(nor, i * 3); P[i].toArray(rp, i * 3); Nn[i].toArray(rn, i * 3); col.set(C[i], i * 3);
    top4(W[i]).forEach(([j, w], k) => { si[i * 4 + k] = j; sw[i * 4 + k] = w; });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('rpos', new THREE.BufferAttribute(rp, 3)); g.setAttribute('rnor', new THREE.BufferAttribute(rn, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(T);
  main.geometry = g; for (const m of meshes.slice(1)) m.removeFromParent();
  main.frustumCulled = false; main.castShadow = true; main.receiveShadow = true;
  return {bones, main, W1, D, P, Nn, dom, T, W, skel, inv};
}

// 같은 뼈대에 붙는 덧옷(환자복): 몸통 쪽 삼각형만 골라 조금 부풀린다
function garment(R, pick, push, mat, colF) {
  const {P, Nn, dom, T, W, inv, main} = R, keep = [], map = new Map(), P2 = [], W2 = [], N2 = [], C2 = [];
  for (let i = 0; i < T.length; i += 3) { const a = T[i], b = T[i + 1], c = T[i + 2]; if (pick(dom[a], P[a]) && pick(dom[b], P[b]) && pick(dom[c], P[c])) for (const v of [a, b, c]) { if (!map.has(v)) { map.set(v, P2.length); P2.push(P[v].clone().addScaledVector(Nn[v], push(dom[v], P[v]))); W2.push(W[v]); N2.push(Nn[v]); if (colF) C2.push(...colF(dom[v], P[v], Nn[v])); } keep.push(map.get(v)); } }
  const n = P2.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), n3 = new THREE.Matrix3().getNormalMatrix(inv);
  const Nf = normals(P2, keep);
  for (let i = 0; i < n; i++) { P2[i].clone().applyMatrix4(inv).toArray(pos, i * 3); Nf[i].clone().applyMatrix3(n3).normalize().toArray(nor, i * 3); uv[i * 2] = Math.atan2(P2[i].x, P2[i].z) * .5 + P2[i].x; uv[i * 2 + 1] = P2[i].y * 1.6; top4(W2[i]).forEach(([j, w], k) => { si[i * 4 + k] = j; sw[i * 4 + k] = w; }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(keep);
  if (colF) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C2), 3));
  const m = new THREE.SkinnedMesh(g, mat); m.bind(main.skeleton, main.bindMatrix); m.frustumCulled = false; m.castShadow = true; main.parent.add(m); return m;
}

// ---------- 머리카락: 두피에서 늘어뜨린 가닥을 매 순간 중력으로 흔든다 ----------
let hairTexC;
function hairTex() {
  if (hairTexC) return hairTexC;
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); srand(5);
  for (let i = 0; i < 26; i++) { const px = 4 + rnd() * 56, w = .8 + rnd() * 1.6; x.strokeStyle = `rgba(${12 + rnd() * 14},${10 + rnd() * 10},${9 + rnd() * 8},1)`; x.lineWidth = w; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + (rnd() - .5) * 10, 90, px + (rnd() - .5) * 14, 170, px + (rnd() - .5) * 18, 256 - rnd() * 50); x.stroke(); }
  hairTexC = new THREE.CanvasTexture(c); hairTexC.colorSpace = THREE.SRGBColorSpace; return hairTexC;
}
class Hair {
  constructor(head, roots, len, segs = 9, mat = null) {
    this.head = head; this.n = roots.length; this.S = segs; this.len = len;
    this.root = roots; this.p = []; this.o = [];
    const w = V(); head.updateMatrixWorld(true);
    for (let i = 0; i < this.n; i++) { head.localToWorld(w.copy(roots[i].p)); for (let k = 0; k <= segs; k++) { const q = w.clone().add(V(0, -k * len[i] / segs, 0)); this.p.push(q); this.o.push(q.clone()); } }
    const nv = this.n * (segs + 1) * 2, g = new THREE.BufferGeometry(); this.pos = new Float32Array(nv * 3); const uv = new Float32Array(nv * 2), ix = [];
    for (let i = 0; i < this.n; i++) for (let k = 0; k <= segs; k++) { const b = (i * (segs + 1) + k) * 2; uv.set([0, 1 - k / segs, 1, 1 - k / segs], b * 2); if (k < segs) ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); g.computeBoundingSphere();
    this.mesh = new THREE.Mesh(g, mat || new THREE.MeshLambertMaterial({map: hairTex(), alphaTest: .45, side: THREE.DoubleSide, color: 0x0a0807}));
    this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.c = V(); this.cr = .105; this.wind = V();
  }
  update(dt, cam) {
    dt = Math.min(dt, 1 / 30); const S = this.S, w = V(), g = -9.8 * dt * dt; this.cols ||= [{b: this.head, l: this.center, r: this.cr, w: V()}]; for (const c of this.cols) c.b.localToWorld(c.w.copy(c.l));
    for (let i = 0; i < this.n; i++) {
      const b = i * (S + 1); this.head.localToWorld(this.p[b].copy(this.root[i].p)); this.o[b].copy(this.p[b]);
      for (let k = 1; k <= S; k++) { const p = this.p[b + k], o = this.o[b + k]; w.copy(p).sub(o).multiplyScalar(.93); o.copy(p); p.add(w); p.y += g; p.addScaledVector(this.wind, dt * dt); }
      const L = this.len[i] / S;
      for (let it = 0; it < 2; it++) for (let k = 1; k <= S; k++) { const a = this.p[b + k - 1], p = this.p[b + k]; w.subVectors(p, a); const d = w.length() || 1e-6; p.copy(a).addScaledVector(w, L / d); for (const c of this.cols) { const r = w.subVectors(p, c.w), dl = r.length(); if (dl < c.r) p.copy(c.w).addScaledVector(r, c.r / dl); } }
    }
    // 카메라를 향하는 띠
    const P = this.pos, side = V(), tg = V(), view = V();
    for (let i = 0; i < this.n; i++) { const b = i * (S + 1), wid = this.root[i].w; for (let k = 0; k <= S; k++) { const p = this.p[b + k]; tg.subVectors(this.p[b + Math.min(S, k + 1)], this.p[b + Math.max(0, k - 1)]); view.subVectors(cam, p); side.crossVectors(tg, view).normalize().multiplyScalar(wid * (1 - k / S * .55) * .5); const j = (b + k) * 6; P[j] = p.x - side.x; P[j + 1] = p.y - side.y; P[j + 2] = p.z - side.z; P[j + 3] = p.x + side.x; P[j + 4] = p.y + side.y; P[j + 5] = p.z + side.z; } }
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }
}

// ---------- 생김새 정의 ----------
const ell = (dx, dy, rx, ry) => (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
const gauss = (d, r) => Math.exp(-(d * d) / (r * r));
const mixC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const ARM = /upperarm|lowerarm/, LEG = /thigh|calf/, HAND = /hand|index|middle|ring|pinky|thumb/;

// 앙상한 몸: 갈비뼈·등뼈·쇄골이 드러나고 배는 꺼져 있다
function starved(b, p, n, W, k = 1) {
  let d = 0, c = [1, 1, 1];
  const sp2 = W.spine_02, sp3 = W.spine_03, front = n.z > .25;
  if (/spine_0[23]|clavicle/.test(b)) {
    const ry = p.y - sp2.y + .02, ax = Math.abs(p.x);
    if (ry > -.05 && ry < .26 && (front || ax > .09)) { const rib = Math.sin((ry - ax * ax * 3) * Math.PI * 2 / .046); d += (rib * .0065 - .011) * k; c = mixC(c, [.82, .78, .8], Math.max(0, -rib) * .5); }
  }
  if (b === 'spine_01' || (b === 'pelvis' && p.y > W.pelvis.y)) { if (front) d -= .03 * k; c = [.9, .87, .87]; }
  if (/spine|pelvis/.test(b) && n.z < -.6 && Math.abs(p.x) < .03) d += .011 * k * (.5 + .5 * Math.sin(p.y * Math.PI * 2 / .046));
  // 쇄골
  if (/clavicle|spine_03/.test(b) && front) { const y0 = sp3.y + .16 - Math.abs(p.x) * .15; d += .008 * gauss(p.y - y0, .012) * k - .008 * gauss(p.y - y0 + .025, .012) * k; }
  if (ARM.test(b) || LEG.test(b)) d -= .011 * k;
  for (const j of ['lowerarm_l', 'lowerarm_r', 'calf_l', 'calf_r', 'hand_l', 'hand_r']) { const dist = p.distanceTo(W[j]); d += .012 * gauss(dist, .045) * k; if (dist < .06) c = mixC(c, [.78, .7, .72], .6); }
  if (HAND.test(b)) { d -= .004 * k; c = mixC(c, [.55, .5, .5], .4); }
  // 손끝·발끝은 검게 썩었다
  for (const s of ['l', 'r']) for (const f of ['index', 'middle', 'ring', 'pinky', 'thumb']) { const q = W[f + '_04_leaf_' + s]; if (q && p.distanceTo(q) < .04) c = mixC(c, [.25, .2, .22], 1 - p.distanceTo(q) / .04); }
  return {d, c};
}

const SPECS = {
  raw: {sub: 0},
  friend: {sub: 1, relax: 7, scale: 1.05, mitt: 1,
    sculpt(b, p, n, W) { if (/spine_0[23]|clavicle/.test(b) && n.z > 0) { const lim = W.spine_03.z + .085; if (p.z > lim) return {o: V(0, 0, (lim - p.z) * .85)}; } }},
  // 키다리: 2.5m. 목과 팔이 길고, 눈 없는 얼굴에 세로로 찢어진 입
  long: {sub: 1, headSub: 1, relax: 1, scale: 1.13,
    len: {spine_02: 1.15, spine_03: 1.2, Head: 1.45, lowerarm_l: 1.3, lowerarm_r: 1.3, hand_l: 1.55, hand_r: 1.55, calf_l: 1.1, calf_r: 1.1, foot_l: 1.18, foot_r: 1.18,
      ...Object.fromEntries(['l', 'r'].flatMap(s => ['index', 'middle', 'ring', 'pinky'].flatMap(f => [[`${f}_02_${s}`, 2], [`${f}_03_${s}`, 2.1], [`${f}_04_leaf_${s}`, 2.2]])))},
    sculpt(b, p, n, W) {
      const r = starved(b, p, n, W, 1.2);
      if (b === 'Head' || b === 'neck_01') {
        const H = W.Head, hy = p.y - H.y;
        // 머리를 위아래로 길게
        if (b === 'Head') r.o = V(p.x * -.08, Math.max(0, hy) * .28, (p.z - H.z) * .05);
        if (b === 'neck_01') { r.d = (r.d || 0) - .01; const nk = Math.sin((p.y - W.neck_01.y) * 60); r.d += nk * .003; }
        const cy = H.y + .085, F = n.z > .35;
        if (b === 'Head' && F) {
          const e = ell(p.x, p.y - cy, .03 * (1 - Math.abs(p.y - cy) * 3), .088);
          if (e < 1) { r.d = (r.d || 0) - .04 * Math.sqrt(1 - e); r.c = mixC([.22, .03, .03], [0, 0, 0], Math.pow(1 - e, .5)); }
          else if (e < 1.9) { r.d = (r.d || 0) + .007 * (1 - Math.abs(e - 1.35) / .55); r.c = mixC([.42, .12, .12], [1, 1, 1], Math.pow((e - 1) / .9, .7)); }
          // 눈이 있어야 할 자리는 피부로 덮여 꺼져 있다
          for (const s of [-1, 1]) { const ee = ell(p.x - s * .036, p.y - (H.y + .15), .02, .013); if (ee < 1) { r.d = (r.d || 0) - .01 * (1 - ee); r.c = mixC(r.c, [.45, .38, .4], 1 - ee); } }
          // 턱 아래로 흘러내린 검붉은 침
          if (Math.abs(p.x) < .012 && p.y < cy - .07 && p.y > cy - .2) r.c = mixC(r.c, [.18, .04, .04], .8 * (1 - Math.abs(p.x) / .012));
        }
      }
      if (/spine_03|clavicle/.test(b) && n.z > .3 && Math.abs(p.x) < .01 + (W.spine_03.y + .2 - p.y) * .03 && p.y > W.spine_03.y - .15) r.c = mixC(r.c, [.2, .05, .05], .5);
      return r;
    }},
  // 천장을 기는 여자: 퀭한 두 눈구멍, 벌어진 입, 긴 검은 머리
  ceil: {sub: 0, headSub: 2, relax: 1, scale: 1,
    len: {lowerarm_l: 1.2, lowerarm_r: 1.2, hand_l: 1.25, hand_r: 1.25, Head: 1.25,
      ...Object.fromEntries(['l', 'r'].flatMap(s => ['index', 'middle', 'ring', 'pinky'].flatMap(f => [[`${f}_02_${s}`, 1.6], [`${f}_03_${s}`, 1.7], [`${f}_04_leaf_${s}`, 1.7]])))},
    sculpt(b, p, n, W) { const r = starved(b, p, n, W, .9); return face(b, p, n, W, r, .9); }},
  // 휠체어의 환자: 고개 숙인 채 앉아 있다. 환자복.
  nurse: {sub: 0, headSub: 2, relax: 1, scale: 1.04, len: {neck_01: 1.6, Head: 1.08, lowerarm_l: 1.15, lowerarm_r: 1.15, hand_l: 1.2, hand_r: 1.2,
      ...Object.fromEntries(['l', 'r'].flatMap(s => ['index', 'middle', 'ring', 'pinky'].flatMap(f => [[`${f}_02_${s}`, 1.5], [`${f}_03_${s}`, 1.6], [`${f}_04_leaf_${s}`, 1.6]])))},
    sculpt(b, p, n, W) { return starved(b, p, n, W, .8); }},
  // 집도의: 두꺼운 수술복, 마스크와 반사경, 오른손의 톱
  surgeon: {sub: 1, headSub: 0, relax: 2, scale: 1.17, len: {lowerarm_l: 1.08, lowerarm_r: 1.08, hand_l: 1.1, hand_r: 1.1, spine_03: 1.08, neck_01: 1.15},
    sculpt(b, p, n, W) { const r = {d: 0, c: [.75, .72, .7]}; if (/spine|clavicle/.test(b)) r.d += .018; if (HAND.test(b)) { r.c = [.12, .13, .12]; r.d += .003; } return r; }},
  // 조문객: 검은 면사포와 상복
  mourner: {sub: 0, headSub: 2, relax: 1, scale: 1.03, len: {neck_01: 1.35, Head: 1.12, lowerarm_l: 1.18, lowerarm_r: 1.18, hand_l: 1.25, hand_r: 1.25,
      ...Object.fromEntries(['l', 'r'].flatMap(s => ['index', 'middle', 'ring', 'pinky'].flatMap(f => [[`${f}_02_${s}`, 1.7], [`${f}_03_${s}`, 1.8], [`${f}_04_leaf_${s}`, 1.8]])))},
    sculpt(b, p, n, W) { const r = face(b, p, n, W, starved(b, p, n, W, .8), 1.15); if (b === 'Head' && n.z > .2) for (const s of [-1, 1]) if (Math.abs(p.x - s * .034) < .008 && p.y < W.Head.y + .11 && p.y > W.Head.y - .02) r.c = [.05, .04, .05]; return r; }},
  // 기는 자: 다리가 없는 무덤지기
  crawler: {sub: 1, headSub: 1, relax: 1, scale: 1.1, len: {calf_l: .14, calf_r: .14, foot_l: .1, foot_r: .1, ball_l: .3, ball_r: .3, lowerarm_l: 1.35, lowerarm_r: 1.35, hand_l: 1.45, hand_r: 1.45, spine_02: 1.15, Head: 1.3,
      ...Object.fromEntries(['l', 'r'].flatMap(s => ['index', 'middle', 'ring', 'pinky'].flatMap(f => [[`${f}_02_${s}`, 1.7], [`${f}_03_${s}`, 1.7], [`${f}_04_leaf_${s}`, 1.7]])))},
    sculpt(b, p, n, W) { const r = face(b, p, n, W, starved(b, p, n, W, 1.35), 1.35); if (/calf|foot|ball/.test(b)) r.c = [.25, .08, .07]; else r.c = mixC(r.c, [.5, .52, .42], .45); return r; }},
  patient: {sub: 0, headSub: 2, relax: 1, scale: 1, len: {Head: 1.1},
    sculpt(b, p, n, W) { const r = starved(b, p, n, W, .6); return face(b, p, n, W, r, 1); }},
};
// 간호사 붕대 색: 줄무늬 천, 눈자리에 번진 피, 피눈물, 꿰맨 입
function bandageCol(H, p, n) {
  const hy = p.y - H.y, band = .5 + .5 * Math.sin(hy * 160 + p.x * 40 + p.z * 25), dirt = .5 + .5 * Math.sin(p.x * 90) * Math.sin(p.y * 70);
  let c = mixC([.78, .74, .64], [.55, .5, .4], band * .45 + dirt * .35);
  if (n.z > .15) {
    for (const s of [-1, 1]) { const e = ell(p.x - s * .034, p.y - (H.y + .118), .026, .02); if (e < 1) c = mixC([.45, .03, .02], [.18, .0, .0], Math.pow(1 - e, .6)); else if (e < 3) c = mixC([.55, .1, .07], c, (e - 1) / 2); }
    for (const s of [-1, 1]) if (Math.abs(p.x - s * .036) < .007 && p.y < H.y + .11 && p.y > H.y - .01) c = mixC(c, [.4, .03, .02], .9 - Math.abs(p.x - s * .036) * 60);
    if (Math.abs(p.y - (H.y + .045)) < .005 && Math.abs(p.x) < .03) c = [.15, .02, .02];
    if (Math.abs(p.y - (H.y + .045)) < .014 && Math.abs(p.x) < .028 && Math.abs(Math.sin(p.x * 260)) < .22) c = [.1, .06, .05];
  }
  return c;
}
// 사람 같은 얼굴이 무너진 모습: 깊은 눈구멍과 아래로 처진 입
function face(b, p, n, W, r, k) {
  if (b !== 'Head' || n.z < .2) return r;
  const H = W.Head;
  for (const s of [-1, 1]) { const e = ell(p.x - s * .034, p.y - (H.y + .118), .021, .016); if (e < 1) { r.d = (r.d || 0) - .03 * k * Math.sqrt(1 - e); r.c = mixC([.12, .09, .09], [0, 0, 0], Math.pow(1 - e, .4)); } else if (e < 2.2) r.c = mixC([.4, .3, .32], r.c || [1, 1, 1], (e - 1) / 1.2); }
  const m = ell(p.x, p.y - (H.y + .045), .022, .026 * k);
  if (m < 1) { r.d = (r.d || 0) - .035 * Math.sqrt(1 - m); r.c = mixC([.1, .02, .02], [0, 0, 0], Math.pow(1 - m, .5)); }
  else if (m < 1.8) r.c = mixC([.5, .3, .3], r.c || [1, 1, 1], (m - 1) / .8);
  r.d = (r.d || 0) - .006 * gauss(Math.abs(p.x) - .05, .012) * gauss(p.y - (H.y + .07), .03);
  return r;
}

// ---------- 이빨: 찢어진 입 가장자리를 따라 안쪽을 향해 박는다 ----------
function teeth(R, cy, rx, ry, count) {
  const {P, Nn, dom, bones} = R, head = bones.Head, g = new THREE.Group();
  const geo = new THREE.ConeGeometry(.0035, 1, 5, 1).translate(0, .5, 0), mat = new THREE.MeshPhysicalMaterial({color: 0xa8946c, roughness: .35, clearcoat: 1, clearcoatRoughness: .1});
  srand(3);
  for (let i = 0; i < count; i++) {
    const a = i / count * Math.PI * 2 + rnd() * .1, ey = Math.sin(a) * ry * 1.0, ex = Math.cos(a) * rx * (1 - Math.abs(ey) * 3) * 1.1;
    let best = -1, bd = 1e9; for (let j = 0; j < P.length; j++) { if (dom[j] !== 'Head' || Nn[j].z < .3) continue; const dd = (P[j].x - ex) ** 2 + (P[j].y - cy - ey) ** 2; if (dd < bd) { bd = dd; best = j; } }
    const at = P[best].clone(), inward = V(-Math.cos(a) * .7, -Math.sin(a) * .45, -.55).normalize();
    const t = new THREE.Mesh(geo, mat); t.scale.set(.7 + rnd() * .7, .012 + rnd() * .022 + (Math.abs(Math.sin(a)) < .5 ? .012 : 0), .7 + rnd() * .6); inward.x += (rnd() - .5) * .5; inward.y += (rnd() - .5) * .4; inward.normalize();
    t.position.copy(at).addScaledVector(Nn[best], -.004); t.quaternion.setFromUnitVectors(V(0, 1, 0), inward); t.castShadow = true; g.add(t);
  }
  // 입 안: 젖은 검붉은 살
  const inner = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshPhysicalMaterial({color: 0x2a0404, roughness: .25, clearcoat: 1}));
  inner.scale.set(rx * .9, ry * .95, .03); let fz = -1e9; for (let j = 0; j < P.length; j++) if (dom[j] === 'Head' && Math.abs(P[j].x) < .01 && Math.abs(P[j].y - cy) < .02) fz = Math.max(fz, P[j].z);
  inner.position.set(0, cy, fz - .045); g.add(inner);
  g.updateMatrixWorld(true); head.updateMatrixWorld(true);
  for (const c of [...g.children]) head.attach(c);
  return g;
}

// ---------- 만들기 ----------
export function makeCreature(kind, tint = 0x8a3a30) {
  const spec = SPECS[kind] || SPECS.raw, src = /long|raw|surgeon|crawler/.test(kind) ? LIB.male : LIB.female;
  const obj = new THREE.Group(), body = skClone(src); obj.add(body);
  const R = rebuild(body, spec), {bones, main} = R;
  main.material = kind === 'friend' ? new THREE.MeshStandardMaterial({color: tint, roughness: .9}) : kind === 'raw' ? new THREE.MeshStandardMaterial({color: 0x999999}) : skinMat({surgeon: 'patient', mourner: 'patient', crawler: 'long'}[kind] || kind);
  const C = {kind, obj, body, bones, mesh: main, mixer: new THREE.AnimationMixer(body), act: null, hair: null, t: 0, twitch: 0, look: null, lookW: 0, stut: 0, stAcc: 0, pose: {}};
  if (kind === 'long') {
    teeth(R, R.W1.Head.y + .085, .028, .088, 58);
    // 입에서 늘어지는 끈적한 침
    const inv = new THREE.Matrix4().copy(bones.Head.matrixWorld).invert(), H = R.W1.Head; let fz = -1; R.P.forEach((p, i) => { if (R.dom[i] === 'Head' && Math.abs(p.x) < .01 && Math.abs(p.y - (H.y + .02)) < .02) fz = Math.max(fz, p.z); });
    C.drool_ = 1; const roots = [-.012, -.004, .006, .014].map((x, i) => ({p: V(x, H.y + .012 + i % 2 * .012, fz - .006).applyMatrix4(inv), w: .0035}));
    C.drool = new Hair(bones.Head, roots, [.16, .32, .22, .12], 7, new THREE.MeshPhysicalMaterial({color: 0x3a0806, roughness: .1, clearcoat: 1, side: THREE.DoubleSide}));
    C.drool.cols = [];
  }
  { const hq = new THREE.Quaternion(); bones.Head.getWorldQuaternion(hq); C.faceL = V(0, 0, 1).applyQuaternion(hq.invert()); }
  if (kind === 'ceil' || kind === 'patient') {
    // 두피에서 가닥 뿌리를 고른다
    const H = R.W1.Head, roots = [], inv = new THREE.Matrix4().copy(bones.Head.matrixWorld).invert(); srand(kind === 'ceil' ? 9 : 4);
    R.P.forEach((p, i) => { if (R.dom[i] !== 'Head') return; const up = p.y - H.y; const fr = p.z - H.z; if (up > .12 - (fr < 0 ? .1 : 0) && !(fr > .05 && up < .19) && rnd() < .55) roots.push({p: p.clone().addScaledVector(R.Nn[i], .006).applyMatrix4(inv), w: .012 + rnd() * .01}); });
    const len = roots.map(() => (kind === 'ceil' ? .62 : .5) + rnd() * .25);
    C.hair = new Hair(bones.Head, roots, len); C.hair.center = H.clone().add(V(0, .095, 0)).applyMatrix4(inv); C.hair.cr = .1;
    const loc = (bn, wp) => wp.clone().applyMatrix4(new THREE.Matrix4().copy(bones[bn].matrixWorld).invert());
    C.hair.cols = [{b: bones.Head, l: C.hair.center, r: .1, w: V()}, {b: bones.spine_03, l: loc('spine_03', R.W1.spine_03.clone().add(V(0, .08, .01))), r: .15, w: V()}, {b: bones.neck_01, l: loc('neck_01', R.W1.neck_01), r: .065, w: V()},
      ...['l', 'r'].map(s => ({b: bones['upperarm_' + s], l: loc('upperarm_' + s, R.W1['upperarm_' + s]), r: .075, w: V()}))];
  }
  if (kind === 'nurse') {
    // 피 묻은 간호복과 모자
    garment(R, (b, p) => /spine|pelvis|clavicle/.test(b) || /upperarm/.test(b) || (/thigh/.test(b) && p.y > R.W1.calf_l.y + .12), (b, p) => .012 + Math.sin(p.y * 50) * .002, new THREE.MeshStandardMaterial({...(() => { const t = clothSet(.7, [.6, .58, .52]); t.albedo.repeat.set(2, 2); t.normal.repeat.set(2, 2); return {map: t.albedo, normalMap: t.normal}; })(), color: 0xe8eeee, vertexColors: true, roughness: .95, side: THREE.DoubleSide}), (b, p, n) => {
      // 핏자국: 가슴께 튄 피와 치맛단에 번진 피
      const sp = Math.sin(p.x * 37 + p.y * 11) * Math.sin(p.y * 29 - p.z * 23) + Math.sin(p.x * 71 - p.y * 53) * .5, hem = Math.max(0, 1 - (p.y - R.W1.calf_l.y - .12) / .25);
      const k = Math.min(1, Math.max(0, (sp - .55) * 3) * (n.z > 0 ? 1 : .4) + hem * (.5 + .5 * Math.sin(p.x * 40 + p.z * 30)));
      return mixC([.62, .66, .68], [.32, .03, .02], k);
    });
    const H = R.W1.Head;
    garment(R, (b, p) => b === 'Head' && p.y > H.y - .03, () => .007, new THREE.MeshStandardMaterial({vertexColors: true, roughness: .95, side: THREE.DoubleSide}), (b, p, n) => bandageCol(H, p, n));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.088, .1, .075, 20, 1, true, Math.PI * .2, Math.PI * 1.6), new THREE.MeshStandardMaterial({color: 0xcfc6b4, roughness: .9, side: THREE.DoubleSide}));
    cap.position.set(0, H.y + .2, H.z - .015); cap.rotation.x = -.35; const cross = new THREE.Mesh(new THREE.BoxGeometry(.028, .028, .004), new THREE.MeshStandardMaterial({color: 0x7a0a08})); cross.position.set(0, H.y + .2, H.z + .085); cross.rotation.x = -.35;
    const g = new THREE.Group(); g.add(cap, cross); body.add(g); g.updateMatrixWorld(true); bones.Head.updateMatrixWorld(true); for (const m of [cap, cross]) bones.Head.attach(m);
  }
  if (kind === 'surgeon') {
    const W = R.W1, H = W.Head, t = clothSet(.42, [.4, .56, .52]); for (const q of [t.albedo, t.normal]) q.repeat.set(2, 2);
    const cl = new THREE.MeshStandardMaterial({map: t.albedo, normalMap: t.normal, roughness: .92, side: THREE.DoubleSide, vertexColors: true}), std = (color, roughness = .7, o) => new THREE.MeshStandardMaterial({color, roughness, side: THREE.DoubleSide, ...o});
    // 가운과 핏자국 앞치마
    garment(R, b => /spine|pelvis|clavicle|upperarm|lowerarm|neck/.test(b), (b, p) => (/spine|pelvis/.test(b) ? .03 : .02) + Math.sin(p.y * 52 + p.x * 22) * .004, cl, (b, p, n) => { const ap = n.z > .1 && Math.abs(p.x) < .17 && p.y < W.spine_03.y + .12; const sp = Math.sin(p.x * 23 + 2 * Math.sin(p.y * 13)) * Math.sin(p.y * 15 + 2.4 * Math.sin(p.x * 19 + 1)) + Math.sin(p.x * 61 + p.y * 47) * .3; return ap ? mixC([.4, .42, .38], [.2, .012, .01], Math.min(1, Math.max(0, sp + .25 + (W.spine_02.y - p.y) * 1.5) * 1.2)) : /lowerarm/.test(b) ? mixC([.42, .46, .43], [.2, .03, .02], .75) : [.44, .5, .46]; });
    garment(R, b => /thigh|calf/.test(b), (b, p) => .016 + Math.sin(p.y * 40) * .003, std(0x26322f, .95)); garment(R, b => /foot|ball/.test(b), () => .012, std(0x0c0d0c, .4));
    const hold = (bone, o, pos, rot, sc) => { o.position.copy(pos); if (rot) o.rotation.set(...rot); if (sc) o.scale.set(...sc); o.traverse(m => { m.castShadow = true; }); body.add(o); o.updateMatrixWorld(true); bones[bone].updateMatrixWorld(true); bones[bone].attach(o); return o; };
    const M3 = (g, m) => new THREE.Mesh(g, m), pv = W.pelvis;
    { const len = pv.y - W.foot_l.y - .16, g = new THREE.CylinderGeometry(.165, .27, len, 30, 8, true), q = g.attributes.position, col = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(x, z), k = 1 + Math.sin(a * 9) * .05 * (.5 - y / len) + (Math.abs(a) > 2.9 ? -.05 : 0); q.setX(i, x * k); q.setZ(i, z * k * .82); const f = Math.abs(a) < .7, d = Math.max(0, .5 - y / len) * .7 + (Math.sin(a * 17 + y * 13) * .5 + .5) * .4; col.set(f ? mixC([.4, .42, .38], [.17, .012, .01], Math.min(1, d + .25)) : mixC([.44, .5, .46], [.2, .03, .03], Math.max(0, d - .35)), i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); g.translate(0, -len / 2, 0); C.skirt = M3(g, cl); C.skirt.castShadow = true; C.skirt.frustumCulled = false; C.skirtY = 1; obj.add(C.skirt); }
    garment(R, (b, p) => b === 'Head' && p.y < H.y + .085 && p.z > H.z - .06, () => .013, std(0xffffff, .95, {vertexColors: true}), (b, p, n) => mixC([.36, .37, .33], [.16, .015, .01], Math.exp(-((p.x + .012) ** 2 + (p.y - H.y - .035) ** 2) / .0009) + Math.max(0, Math.sin(p.x * 90) * Math.sin(p.y * 70)) * .25));
    garment(R, (b, p) => b === 'Head' && p.y > H.y + .145, () => .016, std(0x4f6f68, .95));
    let fz = -1; R.P.forEach((p, i) => { if (R.dom[i] === 'Head' && Math.abs(p.x) < .05 && Math.abs(p.y - (H.y + .118)) < .02) fz = Math.max(fz, p.z); });
    for (const q of [-1, 1]) { hold('Head', M3(new THREE.CylinderGeometry(.027, .03, .03, 18), std(0x15120f, .5, {metalness: .5})), V(q * .034, H.y + .118, fz + .002), [Math.PI / 2, 0, 0]); hold('Head', M3(new THREE.CircleGeometry(.022, 18), std(0x20140a, .1, {emissive: 0xc8782a, emissiveIntensity: .35})), V(q * .034, H.y + .118, fz + .0185)); }
    hold('Head', M3(new THREE.TorusGeometry(.1, .008, 6, 28), std(0x1a1512, .8)), V(0, H.y + .165, H.z + .012), [Math.PI / 2 - .12, 0, 0], [1, 1.16, 1]);
    const dish = new THREE.Group(), d1 = M3(new THREE.SphereGeometry(.075, 22, 8, 0, 6.29, 0, .75), std(0xd8dcd8, .12, {metalness: 1, emissive: 0x20262a})); d1.rotation.x = -Math.PI / 2; d1.position.z = .055; dish.add(d1, M3(new THREE.TorusGeometry(.05, .005, 6, 22), std(0x777777, .3, {metalness: .9}))); hold('Head', dish, V(.012, H.y + .205, fz + .02), [-.35, .15, 0]);
    // 뼈톱
    const saw = new THREE.Group(), stl = std(0x9a9c98, .3, {metalness: .85}); const S = new THREE.Shape(); S.moveTo(0, 0); S.lineTo(.4, .015); S.lineTo(.41, .075); S.lineTo(0, .1); for (let i = 0; i < 1; i++) S.lineTo(0, 0); const bl = M3(new THREE.ExtrudeGeometry(S, {depth: .004, bevelEnabled: false}), stl); saw.add(bl); for (let i = 0; i < 26; i++) { const c = M3(new THREE.ConeGeometry(.007, .014, 3), stl); c.position.set(.01 + i * .015, -.002 + i * .0006, .002); c.rotation.z = Math.PI; saw.add(c); } const hd = M3(new THREE.TorusGeometry(.045, .013, 8, 16), std(0x3a2416, .6)); hd.position.set(-.045, .05, .002); saw.add(hd); const bt = M3(new THREE.PlaneGeometry(.22, .06), std(0x4a0a08, .4)); bt.position.set(.25, .04, .0065); saw.add(bt);
    const h = W.hand_r, dir = W.middle_01_r.clone().sub(h).normalize(); body.add(saw); saw.position.copy(h).addScaledVector(dir, .1); saw.quaternion.setFromUnitVectors(V(1, 0, 0), V(0, -.5, 1).normalize()); saw.traverse(m => { m.castShadow = true; }); saw.updateMatrixWorld(true); bones.hand_r.updateMatrixWorld(true); bones.hand_r.attach(saw); C.saw = saw;
  }
  if (kind === 'mourner') {
    const W = R.W1, H = W.Head, blk = (o) => new THREE.MeshStandardMaterial({color: 0x2a2830, roughness: .85, side: THREE.DoubleSide, ...o});
    garment(R, b => /spine|pelvis|clavicle|upperarm|lowerarm|thigh|calf|foot|ball/.test(b), (b, p) => (/spine|clav/.test(b) ? .032 : .016) + Math.sin(p.y * 60 + p.x * 25) * .003, blk());
    const pv = W.pelvis, len = pv.y + .06, g = new THREE.CylinderGeometry(.13, .4, len, 40, 10, true), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(x, z), t = .5 - y / len, k = 1 + Math.sin(a * 11 + t) * .09 * t + Math.sin(a * 5) * .05 * t; q.setX(i, x * k); q.setZ(i, z * k); q.setY(i, y - Math.max(0, t - .85) * .3 * (Math.sin(a * 7) * .5 + .5)); } g.translate(0, -len / 2, 0); g.computeVertexNormals();
    // 치마는 골반을 따라가되 늘 곧게 선다
    C.skirt = new THREE.Mesh(g, blk({roughness: .95})); C.skirt.castShadow = true; C.skirtY = pv.y + .05; obj.add(C.skirt); C.skirt.frustumCulled = false;
    const vt = document.createElement('canvas'); vt.width = vt.height = 128; { const x = vt.getContext('2d'); x.fillStyle = 'rgba(10,9,12,.62)'; x.fillRect(0, 0, 128, 128); x.strokeStyle = 'rgba(0,0,0,.95)'; x.lineWidth = 1; for (let i = -128; i < 128; i += 5) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 128, 128); x.moveTo(i + 128, 0); x.lineTo(i, 128); x.stroke(); } x.fillStyle = 'rgba(0,0,0,.95)'; for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(rnd() * 128, rnd() * 128, 5, 0, 7); x.fill(); } }
    const vm = new THREE.CanvasTexture(vt); vm.wrapS = vm.wrapT = THREE.RepeatWrapping; vm.repeat.set(3, 2); vm.colorSpace = THREE.SRGBColorSpace;
    const pts = [[.001, .235], [.06, .228], [.1, .2], [.122, .15], [.128, .08], [.135, 0], [.16, -.1], [.2, -.2], [.23, -.32]].map(a => new THREE.Vector2(...a)), vg = new THREE.LatheGeometry(pts, 36), vq = vg.attributes.position; for (let i = 0; i < vq.count; i++) { const x = vq.getX(i), y = vq.getY(i), z = vq.getZ(i), a = Math.atan2(x, z), t = Math.max(0, .12 - y); const k = 1 + Math.sin(a * 13) * t * .22 + Math.sin(a * 6 + 1) * t * .15; vq.setX(i, x * k); vq.setZ(i, z * k * 1.08 + .01); } vg.computeVertexNormals();
    const veil = new THREE.Mesh(vg, new THREE.MeshStandardMaterial({map: vm, transparent: true, roughness: .9, side: THREE.DoubleSide, depthWrite: false})); veil.position.copy(H); body.add(veil); veil.updateMatrixWorld(true); bones.Head.updateMatrixWorld(true); bones.Head.attach(veil); C.veil = veil;
    // 어깨를 덮는 숄
    const sy = W.spine_03.y, sh = new THREE.LatheGeometry([[.055, .27], [.1, .2], [.19, .13], [.215, .02], [.21, -.12], [.225, -.24], [.235, -.3]].map(a => new THREE.Vector2(...a)), 32), sq = sh.attributes.position; for (let i = 0; i < sq.count; i++) { const x = sq.getX(i), y = sq.getY(i), z = sq.getZ(i), a = Math.atan2(x, z), t = Math.max(0, .15 - y); const k = 1 + Math.sin(a * 9) * t * .16; sq.setX(i, x * k * 1.02); sq.setZ(i, z * k * .8); sq.setY(i, y + Math.sin(a * 8) * t * .05); } sh.computeVertexNormals();
    const shw = new THREE.Mesh(sh, blk({color: 0x34323c, roughness: .95})); shw.position.set(0, sy, W.spine_03.z + .015); shw.castShadow = true; shw.frustumCulled = false; body.add(shw); shw.updateMatrixWorld(true); bones.spine_03.updateMatrixWorld(true); bones.spine_03.attach(shw);
  }
  if (kind === 'crawler') {
    const H = R.W1.Head, t = clothSet(.3, [.22, .2, .16]); garment(R, (b, p) => /spine|clavicle|pelvis/.test(b) || (/upperarm/.test(b) && Math.sin(p.x * 60 + p.z * 90) > -.3), (b, p) => .012 + Math.sin(p.y * 44 + p.x * 31) * .006, new THREE.MeshStandardMaterial({map: t.albedo, normalMap: t.normal, roughness: 1, side: THREE.DoubleSide}));
    // 빛에 번들거리는 눈
    let fz = -1; R.P.forEach((p, i) => { if (R.dom[i] === 'Head' && Math.abs(p.x) < .05 && Math.abs(p.y - (H.y + .15)) < .03) fz = Math.max(fz, p.z); });
    C.eyes = [-1, 1].map(q => { const e = new THREE.Mesh(new THREE.SphereGeometry(.0075, 10, 8), new THREE.MeshBasicMaterial({color: 0xb8c890})); e.position.set(q * .034, H.y + .118, fz - .022); body.add(e); e.updateMatrixWorld(true); bones.Head.updateMatrixWorld(true); bones.Head.attach(e); return e; });
  }
  if (kind === 'friend') {
    // 함께 온 친구: 온몸을 덮는 작업복, 안전모, 얼굴을 다 가리는 방독면, 장갑, 장화, 배낭. 살이 드러나는 곳이 없다
    const W = R.W1, H = W.Head, M = (color, roughness = .8, o) => new THREE.MeshStandardMaterial({color, roughness, side: THREE.DoubleSide, ...o});
    const dark = M(0x1b1d20), rub = M(0x121315, .5), metal = M(0x6d7378, .4, {metalness: .6}), band = M(0xc9ccc4, .5);
    garment(R, b => /spine|clavicle|arm|pelvis|thigh|calf|neck/.test(b), (b, p) => (/spine|pelvis/.test(b) ? .03 : /thigh|calf/.test(b) ? .028 : /neck/.test(b) ? .016 : .02) + Math.sin(p.y * 46 + p.x * 19 + Math.sin(p.z * 23) * 1.5) * .0045 + Math.sin(p.y * 97 - p.x * 41) * .0018, (() => { const t = clothSet(.0, [.62, .62, .6]); t.albedo.repeat.set(2, 2); t.normal.repeat.set(2, 2); return M(tint, .95, {map: t.albedo, normalMap: t.normal}); })());
    garment(R, b => /hand/.test(b), () => .007, dark); garment(R, b => /foot|ball/.test(b), () => .017, rub); garment(R, b => b === 'Head' || b === 'neck_01', () => .008, dark);
    const hold = (bone, geo, mat, pos, rot, sc) => { const m = new THREE.Mesh(geo, mat); m.position.copy(pos); if (rot) m.rotation.set(...rot); if (sc) m.scale.set(...sc); m.castShadow = true; body.add(m); m.updateMatrixWorld(true); bones[bone].updateMatrixWorld(true); bones[bone].attach(m); return m; };
    // 팔·다리를 감싸는 띠: 그 자리의 굵기를 재서 맞춘다
    const ring = (bone, a, b, t, h, pad, mat) => {
      const c = W[a].clone().lerp(W[b], t), ax = W[b].clone().sub(W[a]).normalize(), d = V(); let r = 0; const re = new RegExp(bone);
      R.P.forEach((p, i) => { if (!re.test(R.dom[i])) return; d.subVectors(p, c); const k = d.dot(ax); if (Math.abs(k) < .035) r = Math.max(r, d.addScaledVector(ax, -k).length()); });
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r + pad, r + pad, h, 22), mat); m.position.copy(c); m.quaternion.setFromUnitVectors(V(0, 1, 0), ax); m.castShadow = true; body.add(m); m.updateMatrixWorld(true); bones[bone].attach(m);
    };
    for (const q of ['l', 'r']) { ring('lowerarm_' + q, 'lowerarm_' + q, 'hand_' + q, .95, .05, .016, dark); ring('calf_' + q, 'calf_' + q, 'foot_' + q, .8, .13, .03, rub); ring('upperarm_' + q, 'upperarm_' + q, 'lowerarm_' + q, .6, .03, .022, band); }
    // 몸통 크기
    const box = (re, y0, y1) => { const b = new THREE.Box3(); R.P.forEach((p, i) => { if (re.test(R.dom[i]) && p.y >= y0 && p.y <= y1) b.expandByPoint(p); }); return b; };
    const by = W.spine_01.y, w = box(/spine|pelvis/, by - .04, by + .04), wc = w.getCenter(V()), ws = w.getSize(V());
    hold('pelvis', new THREE.CylinderGeometry(1, 1, .055, 32), dark, V(wc.x, by, wc.z), null, [ws.x / 2 + .042, 1, ws.z / 2 + .042]); hold('pelvis', new THREE.BoxGeometry(.06, .045, .02), metal, V(wc.x, by, w.max.z + .044));
    const ch = box(/spine/, W.spine_03.y - .05, W.spine_03.y + .16), cy = W.spine_03.y + .02;
    const rounded = (x, y, z, r) => { const S = new THREE.Shape(), a = x / 2 - r, b = y / 2 - r; S.absarc(a, b, r, 0, Math.PI / 2); S.absarc(-a, b, r, Math.PI / 2, Math.PI); S.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); S.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); return new THREE.ExtrudeGeometry(S, {depth: z, bevelSize: .015, bevelThickness: .015, bevelSegments: 3, curveSegments: 6}).translate(0, 0, -z / 2); };
    hold('spine_03', rounded(.25, .36, .1, .05), M(0x34382f), V(0, cy - .01, ch.min.z - .07)); hold('spine_03', rounded(.18, .13, .04, .03), M(0x2a2d26), V(0, cy - .09, ch.min.z - .15));
    // 가슴 주머니와 멜빵
    const rig = M(0x34382f); hold('spine_03', rounded(.25, .17, .035, .03), rig, V(0, cy - .055, ch.max.z + .022)); for (const q of [-1, 0, 1]) hold('spine_03', rounded(.052, .085, .03, .01), M(0x2a2d26), V(q * .078, cy - .075, ch.max.z + .058));
    // 왼손의 손전등
    const hd = W.hand_l, dir = W.middle_01_l.clone().sub(hd).normalize(), gp = hd.clone().addScaledVector(dir, .085).add(V(0, -.042, 0)), qt = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir);
    for (const [r1, r2, h, o, m] of [[.016, .016, .15, 0, dark], [.027, .018, .045, .095, dark]]) { const t = hold('hand_l', new THREE.CylinderGeometry(r1, r2, h, 18), m, V()); bones.hand_l.worldToLocal(t.position.copy(gp).addScaledVector(dir, o)); t.quaternion.copy(bones.hand_l.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qt)); }
    C.lens = hold('hand_l', new THREE.SphereGeometry(.023, 14, 10), new THREE.MeshBasicMaterial({color: 0xfff4dc, fog: false}), gp.clone().addScaledVector(dir, .115)); C.lens.castShadow = false;
    // 머리: 크기를 재서 그대로 덮는다
    const hb = box(/^Head$/, H.y - .1, H.y + 1), c = hb.getCenter(V()), z = hb.getSize(V()), hw = z.x / 2, top = hb.max.y, fz = hb.max.z, ht = z.y;
    const face = V(0, hb.min.y + ht * .47, c.z), glass = new THREE.MeshPhysicalMaterial({color: 0x0b1013, roughness: .08, clearcoat: 1, clearcoatRoughness: .05});
    hold('Head', new THREE.SphereGeometry(1, 28, 20), rub, V(0, face.y - ht * .07, c.z + z.z * .06), null, [hw * 1.06, ht * .43, z.z * .5]);
    hold('Head', new THREE.SphereGeometry(1, 28, 20), glass, V(0, face.y + ht * .04, c.z + z.z * .17), null, [hw * .92, ht * .2, z.z * .43]);
    hold('Head', new THREE.CylinderGeometry(.026, .032, .05, 20), dark, V(0, face.y - ht * .27, fz + .012), [Math.PI / 2 + .25, 0, 0]);
    for (const q of [-1, 1]) { hold('Head', new THREE.CylinderGeometry(.034, .034, .032, 22), metal, V(q * hw * .72, face.y - ht * .27, fz - .012), [Math.PI / 2 + .2, 0, -q * .7]); hold('Head', new THREE.CylinderGeometry(.027, .027, .036, 22), dark, V(q * hw * .74, face.y - ht * .27, fz - .01), [Math.PI / 2 + .2, 0, -q * .7]); }
    const hy = hb.min.y + ht * .66, helm = M(tint, .45), rx = hw * 1.2, rz = z.z * .62, rh = top - hy + .03;
    hold('Head', new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), helm, V(0, hy, c.z), null, [rx, rh, rz]);
    hold('Head', new THREE.CylinderGeometry(1, 1.03, .014, 36), helm, V(0, hy, c.z + .012), null, [rx * 1.07, 1, rz * 1.12]);
    hold('Head', new THREE.TorusGeometry(1, .05, 8, 36), band, V(0, hy + rh * .22, c.z), [Math.PI / 2, 0, 0], [rx * .98, rz * .98, .12]);
    hold('Head', new THREE.CylinderGeometry(.022, .026, .03, 20), dark, V(0, hy + rh * .42, c.z + rz * .97), [Math.PI / 2, 0, 0]); hold('Head', new THREE.CircleGeometry(.018, 20), M(0xe8e4d4, .2), V(0, hy + rh * .42, c.z + rz * .97 + .0165));
  }
  if (kind === 'patient') garment(R, (b, p) => /spine|pelvis|clavicle/.test(b) || (/upperarm/.test(b)) || (/thigh/.test(b) && p.y > R.W1.calf_l.y + .2), (b, p) => .014 + Math.sin(p.y * 70 + p.x * 30) * .003, new THREE.MeshStandardMaterial({...(() => { const t = clothSet(.75, [.58, .56, .48]); t.albedo.repeat.set(2, 2); t.normal.repeat.set(2, 2); return {map: t.albedo, normalMap: t.normal}; })(), roughness: .92, side: THREE.DoubleSide}));
  body.updateMatrixWorld(true);
  const lift = kind === 'crawler' ? 0 : -Math.min(R.D.ball_l.y, R.D.foot_l.y);
  body.position.y = lift; obj.scale.setScalar(spec.scale || 1);
  C.play = (name, fade = .35, speed = 1) => { const clip = LIB.clips[name]; if (!clip) return; const a = C.mixer.clipAction(clip); a.setEffectiveTimeScale(speed); if (C.act === a) return; a.reset().play(); if (C.act) a.crossFadeFrom(C.act, fade, false); C.act = a; C.actName = name; };
  C.setSpeed = s => { if (C.act) C.act.setEffectiveTimeScale(s); };
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  const add = (bn, x, y, z) => { const b = bones[bn]; if (!b) return; q.setFromEuler(e.set(x, y, z)); b.quaternion.multiply(q); };
  // 뼈를 원하는 자리로 향하게 한다(팔 뻗기·얼굴 가리기·바닥 짚기)
  const aim = (bn, ch, to) => { const b = bones[bn]; b.updateWorldMatrix(true, false); bones[ch].updateWorldMatrix(false, false); const o = b.getWorldPosition(V()), d = bones[ch].getWorldPosition(V()).sub(o).normalize(), w = to.clone().sub(o).normalize(), r = new THREE.Quaternion().setFromUnitVectors(d, w); b.quaternion.copy(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(r.multiply(b.getWorldQuaternion(new THREE.Quaternion())))); };
  C.arm = (sd, to, pole) => {
    const u = bones['upperarm_' + sd], l = bones['lowerarm_' + sd], h = bones['hand_' + sd]; u.updateWorldMatrix(true, true); const s = u.getWorldPosition(V()), e = l.getWorldPosition(V()), w = h.getWorldPosition(V()), a = s.distanceTo(e), b = e.distanceTo(w), d = to.clone().sub(s), L = Math.min(a + b - .005, Math.max(Math.abs(a - b) + .01, d.length())); d.normalize();
    const x = (a * a - b * b + L * L) / (2 * L), y = Math.sqrt(Math.max(0, a * a - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), el = s.clone().addScaledVector(d, x).addScaledVector(p, y); aim('upperarm_' + sd, 'lowerarm_' + sd, el); aim('lowerarm_' + sd, 'hand_' + sd, s.addScaledVector(d, L));
  };
  C.gait = 0; C.gaitV = 0;
  C.headQ = new THREE.Quaternion(); C.tw = new THREE.Quaternion(); C.twT = new THREE.Quaternion();
  C.update = (dt, cam) => {
    C.t += dt;
    // 멈칫거림: 가끔 몇 초 동안 동작이 끊어진 필름처럼 뚝뚝 넘어간다
    if (C.stut > 0) { C.stut -= dt; C.stAcc += dt; if (C.stAcc > .09) { C.mixer.update(C.stAcc); C.stAcc = 0; } } else C.mixer.update(dt);
    const P = C.pose;
    if (kind === 'long') { add('spine_02', -.28 - (P.lean || 0), 0, 0); add('spine_03', -.14, 0, .05); add('neck_01', -.3, 0, 0); add('Head', .35 + (P.headUp || 0), 0, .38 + (P.tilt || 0)); add('clavicle_l', 0, 0, .08); add('clavicle_r', 0, 0, -.08); }
    if (kind === 'patient') { add('neck_01', -.5 + (P.headUp || 0) * .5, 0, 0); add('Head', -.4 + (P.headUp || 0) * 1.1, 0, .15); }
    if (kind === 'nurse') { add('spine_03', .08, 0, 0); add('neck_01', 0, 0, .28 + (P.tilt || 0)); add('Head', -.05, 0, .3 + (P.tilt || 0) * .6); }
    if (kind === 'surgeon') { obj.updateMatrixWorld(true); const o3 = n => obj.worldToLocal(bones[n].getWorldPosition(V())), pw = o3('pelvis'), a = o3('calf_l'), b = o3('calf_r'), lo = Math.min(a.z, b.z), hi = Math.max(a.z, b.z); C.skirt.position.set(pw.x, pw.y + .06, (lo + hi) / 2 * .55 + pw.z * .45 + .01); C.skirt.scale.set(1, 1, Math.max(1, (hi - lo + .3) / .36)); add('spine_02', -.12, 0, 0); add('neck_01', -.18, 0, 0); add('Head', .12, 0, .12 + (P.tilt || 0)); if (P.saw > .01) { const w = V(-.2, 1.25 + P.saw * .75, .3 + P.saw * .15); obj.updateMatrixWorld(true); const now = bones.hand_r.getWorldPosition(V()); C.arm('r', now.lerp(obj.localToWorld(w), P.saw), V(-1, 0, -.3).applyQuaternion(obj.quaternion)); } }
    if (kind === 'mourner') {
      const k = P.kneel || 0, r = P.reach || 0; add('spine_02', -.1 - k * .35, 0, 0); add('neck_01', -.15 - k * .35, 0, 0); body.position.y = lift - k * .4; obj.updateMatrixWorld(true);
      if (k > .02 || r > .02) for (const q of ['l', 'r']) { const s = q === 'l' ? 1 : -1, now = bones['hand_' + q].getWorldPosition(V()), hd = bones.Head.getWorldPosition(V()), f = V(0, 0, 1).applyQuaternion(obj.quaternion), side = V(s, 0, 0).applyQuaternion(obj.quaternion); const cry = hd.clone().addScaledVector(f, .17).addScaledVector(side, .045).add(V(0, -.03 + Math.sin(C.t * 7) * .006, 0)), rc = hd.clone().addScaledVector(f, .62).addScaledVector(side, .16).add(V(0, -.12 + Math.sin(C.t * 9 + s) * .05, 0)); const to = now.lerp(k > r ? cry : rc, Math.max(k, r)); C.arm(q, to, side.multiplyScalar(.6).add(V(0, -1, 0))); }
      const pw = obj.worldToLocal(bones.pelvis.getWorldPosition(V())); C.skirt.position.set(pw.x, pw.y + .05, pw.z + k * .22); const a = obj.worldToLocal(bones.calf_l.getWorldPosition(V())), b = obj.worldToLocal(bones.calf_r.getWorldPosition(V())), sp = Math.abs(a.z - b.z); if (k < .5) C.skirt.position.z += ((a.z + b.z) / 2 - pw.z) * .5; C.skirt.scale.set(1 + k * .35, Math.max(.2, (pw.y + .05) / C.skirtY), 1 + k * .55 + (k < .5 ? sp * 1.1 : 0));
    }
    if (kind === 'crawler') {
      // 엎드려 두 팔로 몸을 끈다
      body.rotation.x = 1.27; body.position.set(0, .02, -1.02); C.gait += dt * C.gaitV; add('spine_02', -.12, Math.sin(C.gait) * .14, 0); add('spine_03', -.14, Math.sin(C.gait) * .16, 0); add('neck_01', -.45, 0, 0); add('Head', -.5, 0, Math.sin(C.t * .9) * .25);
      for (const q of ['l', 'r']) for (const n of ['thigh_']) { bones[n + q].scale.set(.8, .55, .8); }
      obj.updateMatrixWorld(true); const mv = Math.min(1, C.gaitV / 3);
      for (const q of ['l', 'r']) { const s = q === 'l' ? 1 : -1, ph = C.gait + (s > 0 ? 0 : Math.PI), z = .62 + Math.cos(ph) * .3 * (.3 + mv * .7), y = .06 + Math.max(0, Math.sin(ph)) * .2 * mv + (P.reach || 0) * .7; C.arm(q, obj.localToWorld(V(s * (.34 - (P.reach || 0) * .2), y, z + (P.reach || 0) * .35)), V(s * .8, .9, -.2).applyQuaternion(obj.quaternion)); }
    }
    if (kind === 'ceil') { add('neck_01', .45 * (P.twist ?? 1), 0, 0); add('Head', .7 * (P.twist ?? 1), 0, Math.PI * .5 * (P.twist ?? 1)); }
    // 경련: 목이 엉뚱한 방향으로 순간 꺾였다가 돌아온다
    C.twitch -= dt; if (C.twitch < 0 && kind !== 'friend') { C.twitch = .25 + Math.random() * (P.calm ? 4 : 1.6); C.twT.setFromEuler(e.set((Math.random() - .5) * .7, (Math.random() - .5) * 1.1, (Math.random() - .5) * 1.2)); if (Math.random() < .3) C.twT.identity(); if (Math.random() < .15 && !P.noStut) C.stut = .6 + Math.random() * 1.2; }
    if (C.look && C.lookW > 0) {
      const hb = bones.Head; hb.updateWorldMatrix(true, false); const wq = hb.getWorldQuaternion(new THREE.Quaternion()), f = C.faceL.clone().applyQuaternion(wq), want = C.look.clone().sub(hb.getWorldPosition(V())).normalize();
      const rot = new THREE.Quaternion().setFromUnitVectors(f, want), ang = 2 * Math.acos(Math.min(1, Math.abs(rot.w))), lim = C.lookLim || 1.3;
      rot.slerp(new THREE.Quaternion(), 1 - Math.min(1, lim / Math.max(ang, 1e-4)) * C.lookW + (1 - C.lookW) * Math.min(1, lim / Math.max(ang, 1e-4)) * 0);
      if (C.lookW < 1) rot.slerp(new THREE.Quaternion(), 1 - C.lookW);
      const pq = hb.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); hb.quaternion.copy(pq.multiply(rot.multiply(wq)));
    }
    C.tw.slerp(C.twT, Math.min(1, dt * 22)); bones.Head.quaternion.multiply(C.tw);
    if ((C.hair || C.drool) && cam) obj.updateMatrixWorld(true);
    if (C.hair && cam) C.hair.update(dt, cam);
    if (C.drool && cam) C.drool.update(dt, cam);
  };
  C.attachHair = scene => { if (C.hair) scene.add(C.hair.mesh); if (C.drool) scene.add(C.drool.mesh); };
  C.mesh.userData.creature = C;
  return C;
}
