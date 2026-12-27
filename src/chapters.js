// 3장 수술 병동 · 4장 안뜰과 예배당 · 5장 묘실과 연구실: 물건, 퍼즐, 사건, 목표
// 진행은 모두 G.flags 에만 적는다. 화면의 모습은 sync() 가 깃발을 보고 맞춘다(저장·다시 시작·같이 하기가 같은 길을 쓴다).
import * as THREE from 'three';
import {mats, box, cyl, mm, mp, paperTex, PROPS} from './level.js';
import {drawTex, clothSet, srand, rnd} from './tex.js';
import {S} from './audio.js';
import {TAGS} from './book.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = Math.random, PI = Math.PI;
const far = (p, x, z) => Math.hypot(p.x - x, p.z - z);
export const ORGAN = ['심장', '눈', '폐', '손'];
// 판마다 달라지는 답은 비밀번호에서 뽑는다(같이 하는 친구와 늘 같다)
export function shuffle(code, salt, n) { let s = (+code * 7919 + salt * 104729) % 2147483647 || 1; const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
let FT; const flame = () => { FT ||= drawTex(64, 128, (c, w, h) => { for (const [r, k, y] of [['255,110,30', .55, 1], ['255,176,80', .8, .72], ['255,240,200', 1, .42]]) { const g = c.createRadialGradient(32, 96, 1, 32, 96, 30 * y + 4); g.addColorStop(0, `rgba(${r},${k})`); g.addColorStop(1, `rgba(${r},0)`); c.save(); c.translate(0, 96); c.scale(1, 2.1 * y + .5); c.translate(0, -96); c.fillStyle = g; c.beginPath(); c.moveTo(32, 96 - 62); c.quadraticCurveTo(60, 88, 50, 104); c.quadraticCurveTo(32, 122, 14, 104); c.quadraticCurveTo(4, 88, 32, 34); c.fill(); c.restore(); } }); const s = new THREE.Sprite(new THREE.SpriteMaterial({map: FT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false})); s.center.set(.5, .12); return s; };

// ---------- 3장 ----------
const OR = {
  init(st, L) {
    const G = st.G, M = mats(), ch = this, root = L.root; ch.L = L;
    st.note('OR', 'n_bell', V(24.8, .01, 36.4), '쪽지 읽기'); st.note('OR', 'n_cool', V(35.4, 1.09, 36), '안내문 읽기');
    st.note('OR', 'n_r1', V(37.2, .8, 14.1), '수술 기록 읽기'); st.note('OR', 'n_r2', V(3.2, .8, 26.5), '수술 기록 읽기'); st.note('OR', 'n_r3', V(6.9, .85, 4), '수술 기록 읽기');
    st.item('OR', 'o_key', 'key', V(34.5, .49, 3.4), '소독실 열쇠 줍기', () => st.after('o_key')); st.tagItem('OR', 't_surg', V(23.1, .81, 5.5)); st.tagItem('OR', 't_boy', V(31.6, .49, 5.6));
    // 표본 병 넷
    ch.jars = [[3.6, 1.23, 13.6], [7.6, 1.23, 13.6], [3.6, 1.23, 20.4], [7.6, 1.23, 20.4]].map((p, i) => st.item('OR', 'j' + i, 'jar' + i, V(...p), `표본 병 줍기 (${ORGAN[i]})`, () => st.after('j' + i)));
    // 냉각기 스위치
    { const g = new THREE.Group(); g.add(box(.05, .6, .45, M.steel, 0, 0, 0), box(.03, .12, .3, M.dark, -.03, .18, 0)); const lv = box(.18, .05, .05, M.redGlow, -.1, -.05, 0); lv.rotation.z = -.6; g.add(lv); g.position.set(45.95, 1.4, 28.6); root.add(g); ch.sw = lv; G.addInter({lv: 'OR', p: V(45.8, 1.4, 28.6), r: 2, label: () => '냉각기 스위치 내리기', on: () => !G.flags.o_cool, use: () => { S.thud(V(45.8, 1.4, 28.6)); st.setF('o_cool'); }}); }
    // 호출 벨
    ch.bells = [[4.04, 6.5, 1, '제1수술실'], [26.96, 6, -1, '제2수술실'], [2.04, 25, 1, '회복실'], [45.96, 18, -1, '수술 기록실'], [40.96, 7, -1, '보호자 대기실'], [13.96, 38.5, -1, '탈의실']].map(([x, z, s, n], i) => { const b = box(.03, .2, .14, M.porcelain, x + s * .02, 1.35, z), l = new THREE.Mesh(new THREE.SphereGeometry(.03, 10, 8), new THREE.MeshBasicMaterial({color: 0x802010})); l.position.set(x + s * .05, 1.37, z); root.add(b, l); const o = {x: x + s * .9, z, l, t: 0, n}; G.addInter({lv: 'OR', nt: 1, p: V(x + s * .08, 1.35, z), r: 2, label: () => o.t > 0 ? '호출 벨이 울리는 중' : '호출 벨 누르기', use: () => { if (o.t > 0) return S.deny(); st.ask('bell', i); }}); return o; });
    // 쟁반 셋: 기록에 맞는 병을 놓는다
    ch.slots = [[20.8, 20.5], [26.2, 20.5], [23.5, 24.2]].map(([x, z], i) => { const tag = new THREE.Mesh(new THREE.PlaneGeometry(.16, .1), new THREE.MeshBasicMaterial({map: drawTex(64, 40, (c, w, h) => { c.fillStyle = '#b8b49a'; c.fillRect(0, 0, w, h); c.fillStyle = '#5a0d08'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i + 1, w / 2, h / 2 + 2); }), color: 0x777777})); tag.rotation.x = -PI / 2; tag.position.set(x + .15, .845, z + .1); root.add(tag); const o = {x, z, m: null, k: ''};
      G.addInter({lv: 'OR', p: V(x, .9, z), r: 2, label: () => G.flags['o_t' + i] ? `${i + 1}번 쟁반: ${ORGAN[G.flags['o_t' + i]]} 다시 집기` : `${i + 1}번 쟁반에 병 놓기`, on: () => !G.flags.o_lamp, use: () => ch.tray(st, i)}); return o; });
    st.item('OR', 'o_iron', 'key', V(23.5, .93, 21.7), '철문 열쇠 줍기', () => st.after('o_iron')).vis = () => G.flags.o_lamp;
    // 승강기 문
    for (const s of [-1, 1]) root.add(box(1.48, 2.3, .05, M.steel, 23.5 + s * .75, 1.15, 40.97)); G.addInter({lv: 'OR', p: V(23.5, 1.3, 40.6), r: 1.8, label: () => '승강기', use: () => { S.deny(); G.say('문이 닫힌 채 꿈쩍도 하지 않는다.', 2.5); }});
    // 관람석: 흰 천을 쓴 사람들. 보지 않을 때 이쪽으로 돌아앉는다
    srand(17); const pts = [[.02, 1.28], [.1, 1.25], [.13, 1.14], [.11, 1.02], [.2, .93], [.27, .7], [.3, .4], [.36, .1], [.42, 0]].map(p => new THREE.Vector2(...p)), geo = new THREE.LatheGeometry(pts, 14), q = geo.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(x, z), t = Math.max(0, 1 - y); q.setX(i, x * (1 + Math.sin(a * 7) * t * .09)); q.setZ(i, z * (1 + Math.cos(a * 5) * t * .1) * .85 + (y > 1 ? .04 : 0) + (y < .6 ? .12 : 0)); } geo.computeVertexNormals();
    const seats = []; L.g.forEach((r, z) => r.forEach((c, x) => { if (c === 'P' && x !== 23 && (x + z * 2) % 3 !== 0) seats.push([x + .5, z + .5, Math.abs(x - 23) === 6 || Math.abs(z - 21) === 6 || Math.abs(x - 23) + Math.abs(z - 21) === 9 ? .95 : .4]); }));
    const cl = clothSet(.12, [.62, .61, .56]), I = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({map: cl.albedo, normalMap: cl.normal, roughness: .95, side: THREE.DoubleSide}), seats.length); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; ch.crowd = seats.map(([x, z, y]) => ({x, z, y, a: Math.atan2(23.5 - x, 21 - z) + (R() - .5) * .3})); ch.crowdM = I; ch.turnT = 2; root.add(I); ch.setCrowd();
    // 회복실 커튼 뒤의 그림자
    const sil = (w, h, f) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: drawTex(256, 256, f), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false})); m.castShadow = false; return m; };
    const bg = sil(3, 2.2, (c, w, h) => { const g = c.createRadialGradient(128, 110, 10, 128, 120, 140); g.addColorStop(0, 'rgba(210,160,90,.95)'); g.addColorStop(.6, 'rgba(120,70,30,.6)'); g.addColorStop(1, 'rgba(40,20,8,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(6,3,2,.93)'; c.beginPath(); c.ellipse(118, 62, 17, 21, .15, 0, 7); c.fill(); c.beginPath(); c.moveTo(88, 96); c.quadraticCurveTo(116, 74, 146, 96); c.lineTo(156, 190); c.lineTo(150, 256); c.lineTo(84, 256); c.lineTo(82, 190); c.closePath(); c.fill(); c.fillRect(140, 172, 110, 12); c.beginPath(); c.ellipse(200, 166, 46, 12, 0, 0, 7); c.fill(); });
    const arm = sil(1.1, .5, (c) => { c.fillStyle = 'rgba(6,3,2,.95)'; c.lineWidth = 34; c.strokeStyle = 'rgba(6,3,2,.95)'; c.beginPath(); c.moveTo(20, 40); c.lineTo(110, 150); c.stroke(); c.fillRect(100, 140, 150, 40); }); const sg = new THREE.Group(); arm.position.set(.45, .12, .01); sg.add(bg, arm); sg.position.set(5.58, 1.2, 25); sg.rotation.y = PI / 2; sg.visible = false; root.add(sg); ch.shadow = sg; ch.shArm = arm;
    ch.bags = L.extra.bodyBag || []; ch.bulb = L.extra.opLamp[0].userData.bulb;
  },
  setCrowd() { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0); this.crowd.forEach((c, i) => { m.compose(V(c.x, c.y, c.z), q.setFromAxisAngle(up, c.a), V(1, 1, 1)); this.crowdM.setMatrixAt(i, m); }); this.crowdM.instanceMatrix.needsUpdate = true; },
  async tray(st, i) {
    const G = st.G, F = G.flags, k = 'o_t' + i; if (F[k]) { F[k] = ''; S.pickup(); this.sync(st); return; }
    const have = ORGAN.map((n, j) => j).filter(j => F['j' + j] && ![0, 1, 2].some(q => F['o_t' + q] === String(j))); if (!have.length) { S.deny(); G.say('놓을 표본 병이 없다. 냉장 보관실에 있을 것이다.', 3); return; }
    const v = await G.choose(`${i + 1}번 쟁반`, have.map(j => [String(j), ORGAN[j] + ' 병을 놓는다']), '수술 기록 세 장에 답이 적혀 있다. 읽은 문서는 멈춤 화면의 수첩에서 다시 볼 수 있다.'); if (v === null || F[k]) return; F[k] = v; S.thud(V(this.slots[i].x, .9, this.slots[i].z)); this.sync(st);
    if ([0, 1, 2].every(q => F['o_t' + q])) { await G.wait(.8); if ([0, 1, 2].every(q => +F['o_t' + q] === st.organIdx(q))) st.setF('o_lamp'); else { S.deny(); G.say('쟁반이 하나씩 뒤집힌다. 순서가 틀렸다!', 3.5); for (const q of [0, 1, 2]) F['o_t' + q] = ''; this.sync(st); st.ask('noise', [23.5, 21]); } }
  },
  sync(st) {
    const F = st.G.flags, L = this.L; const cold = L.doors.find(d => d.lock === 'cold'), ster = L.doors.find(d => d.lock === 'ster'); if (F.o_cool) cold.unlocked = 1; if (F.o_ster) ster.unlocked = 1; if (F.o_out) L.doors.find(d => d.lock === 'iron').unlocked = 1;
    this.sw.rotation.z = F.o_cool ? .6 : -.6; const fx = id => L.fixtures.find(f => f.id === id); fx('cold').base = .8; fx('lamp').base = F.o_lamp ? 1 : 0; this.bulb.emissiveIntensity = F.o_lamp ? 4 : 0;
    this.slots.forEach((s, i) => { const v = F['o_t' + i] || ''; if (s.k === v) return; s.k = v; if (s.m) { L.root.remove(s.m); s.m = null; } if (v !== '') { s.m = st.mesh('jar' + v); s.m.position.set(s.x - .08, .84, s.z); L.root.add(s.m); } });
  },
  got(st, k, v, quiet, mine) {
    const G = st.G, F = G.flags; if (quiet) return;
    if (k === 'o_cool') { S.drain(V(8, 1.5, 17)); G.say('멀리서 얼음이 갈라지는 소리가 난다.', 3.5); }
    if (/^j\d/.test(k) && [0, 1, 2, 3].every(i => F['j' + i])) this.lockin(st);
    if (k === 'o_lamp') { S.motor(true); G.silence = 1.2; (async () => { await G.wait(.9); S.ding(); this.crowd.forEach(c => { c.a = Math.atan2(G.P.pos.x - c.x, G.P.pos.z - c.z); }); this.setCrowd(); S.sting(.7); G.P.shake = .4; G.say('무영등이 켜졌다. 수술대 위에 열쇠가 있다.', 4); })(); }
    if (k === 'o_iron') { G.blackout = 1.4; G.blackoutFull = false; S.glass(V(23.5, 5, 21)); G.torchFlicker = 1.2; (async () => { await G.wait(1.5); if (G.lvName !== 'OR') return; st.startSurgeon(V(23.5, 0, 11.5), 'chase'); st.surg.mad = 1; st.X.scream(V(23.5, 1.8, 12.5), 1.8); st.X.callbell(V(23.5, 2.5, 21)); })(); }
  },
  async lockin(st) {
    const G = st.G; if (st.fired.cold) return; st.fired.cold = 1; const d = this.L.doors.find(q => q.lock === 'cold'), inn = () => G.P.pos.x < 11 && G.P.pos.z > 12.5 && G.P.pos.z < 21; await G.wait(1); if (!inn()) return; d.want = 0; d.slam = 1; S.slam(V(d.cx, 1, d.cz)); G.silence = 4; const f = this.L.fixtures.find(q => q.id === 'cold'); f.base = .12; this.swing = 1; await G.wait(1.6); S.creak(V(5.4, 2, 17.6), .8); await G.wait(1.4); S.knock(V(5.4, 1.2, 17.6), 3); await G.wait(1.8); S.breath(G.cam.position.clone(), 1.4); await G.wait(1.4); f.base = .8; if (!st.guest) { d.side = -1; d.want = 1.75; } S.creak(V(d.cx, 1, d.cz), 1.2); this.swing = .3;
  },
  enter(st) {
    const G = st.G; (async () => { S.thud(null); await G.wait(1.2); G.fade(0, 2.6); await G.wait(1.5); G.say('승강기가 1층을 지나쳐 2층에 멈췄다. 문이 등 뒤에서 닫힌다.', 4.5); await G.wait(4.5); this.objective(st); this.roll = 1; S.squeak(V(26.4, .4, 36.4)); })();
    st.startSurgeon(V(38.5, 0, 11));
  },
  restore(st) { const F = st.G.flags; if (F.o_iron) { st.startSurgeon(V(23.5, 0, 11.5), 'chase'); st.surg.mad = 1; } else st.startSurgeon(st.farCell(16)); this.L.fixtures.find(f => f.id === 'cold').base = .8; },
  safe(st) { const F = st.G.flags; return F.o_iron ? V(23.5, 0, 29.4) : V(23.5, 0, 38.6); },
  objText(st) { const F = st.G.flags, n = [0, 1, 2, 3].filter(i => F['j' + i]).length; return F.o_iron ? '구름다리 철문으로 달려라!' : F.o_lamp ? '수술대에서 열쇠를 집어라' : n >= 4 ? '계단식 수술실의 쟁반에 기록대로 병을 놓아라' : F.o_cool ? `냉장 보관실에서 표본 병을 찾아라 (${n}/4)` : F.o_key ? '소독실에서 냉각기를 꺼라' : F.stTry ? '소독실 열쇠를 찾아라 — 보호자 대기실' : '수술 병동에서 나갈 길을 찾아라'; },
  goals(st) { const F = st.G.flags, r = []; const k = i => F['j' + i] || r.push([this.jars[i].m.position.x, this.jars[i].m.position.z]); if (F.o_iron) return [[45.5, 32.5]]; if (F.o_lamp) return [[23.5, 21.7]]; if ([0, 1, 2, 3].every(i => F['j' + i])) return this.slots.filter((s, i) => !F['o_t' + i]).map(s => [s.x, s.z]).concat(st.G.book && ['n_r1', 'n_r2', 'n_r3'].filter(n => !F[n]).map(n => { const p = st.items.find(i => i.key === n).m.position; return [p.x, p.z]; })); if (F.o_cool) { for (let i = 0; i < 4; i++) k(i); return r; } if (F.o_key) return [[45.5, 28.6]]; return [[34.5, 3.4]]; },
  bag(st) { const F = st.G.flags, o = []; if (F.o_key) o.push('소독실 열쇠'); ORGAN.forEach((n, i) => F['j' + i] && ![0, 1, 2].some(q => F['o_t' + q] === String(i)) && o.push(n + ' 병')); if (F.o_iron) o.push('철문 열쇠'); return o; },
  lock(st, d) {
    const G = st.G, F = G.flags, p = V(d.cx, 1, d.cz);
    if (d.lock === 'ster') { if (F.o_key) { st.setF('o_ster'); st.openDoor(d); return; } S.rattle(p); G.P.noise = 5; G.say('잠겨 있다. 열쇠가 필요하다.', 3); if (!F.stTry) { F.stTry = 1; this.objective(st); } }
    else if (d.lock === 'cold') { S.rattle(p); G.say('문이 꽁꽁 얼어붙었다. 냉각기부터 꺼야 한다. 스위치는 소독실에 있을 것이다.', 4); if (!F.stTry && !F.o_key) { F.stTry = 1; this.objective(st); } }
    else { if (F.o_iron) { st.setF('o_out'); st.openDoor(d); return; } S.rattle(p); G.P.noise = 5; G.say('두꺼운 철문이다. 맞는 열쇠가 있어야 한다.', 3); }
  },
  objective(st) { if (st.ch() === this && !st.going) st.G.objective(this.objText(st), 6); },
  update(st, dt, live) {
    const G = st.G, P = G.P, L = this.L;
    for (const b of this.bells) { if (b.t > 0) b.t -= dt; b.l.material.color.setHex(b.t > 0 && Math.sin(G.t * 14) > 0 ? 0xff5030 : 0x601810); }
    // 등을 돌린 사이 관객이 이쪽으로 돌아앉는다
    const inA = Math.abs(P.pos.x - 23.5) < 7 && Math.abs(P.pos.z - 21.5) < 7; if (inA) { this.turnT -= dt; if (this.turnT < 0) { this.turnT = .7; let n = 0; for (const c of this.crowd) { const w = Math.atan2(P.pos.x - c.x, P.pos.z - c.z), da = Math.atan2(Math.sin(w - c.a), Math.cos(w - c.a)); if (Math.abs(da) > .5 && !st.seen(V(c.x, 0, c.z), c.y + .8)) { c.a = w; n++; } } if (n) { this.setCrowd(); if (n > 2 && R() < .4) S.creak(V(this.crowd[0].x, 1, this.crowd[0].z), .35); } } }
    // 승강기 앞 휠체어가 혼자 구른다
    if (this.roll) { const w = L.extra.wheelchair.find(g => Math.abs(g.position.z - 36.4) < 1.2 && g.position.x > 24); if (w && this.roll < 2.4) { this.roll += dt; w.position.x -= dt * .5 * (2.4 - this.roll); } }
    this.swing = Math.max(.12, (this.swing || .12) - dt * .12); this.bags.forEach((b, i) => { b.rotation.x = Math.sin(G.t * 1.7 + i) * .07 * this.swing * 4; b.rotation.y = Math.sin(G.t * .5 + i * 2) * .3; });
    // 커튼 뒤의 수술
    const sh = this.shadow; if (live && !st.fired.shadow && P.pos.x < 10.4 && P.pos.z > 22 && P.pos.z < 30.6) { st.fired.shadow = 1; sh.visible = true; this.shT = 0; G.silence = 6; }
    if (sh.visible) { this.shT += dt; this.shArm.position.x = .45 + Math.sin(this.shT * 5) * .16; if (Math.floor(this.shT / 1.26) !== this.shN) { this.shN = Math.floor(this.shT / 1.26); S.scrape(V(5, 1.2, 25)); } if (this.shT > 11 || P.pos.x < 7.6) { sh.visible = false; G.blackout = .5; G.blackoutFull = true; G.silence = 2; S.sting(.45); S.thud(V(5, 1, 25)); } }
    if (live && P.pos.x > 48.8 && !st.fired.bridge) { st.fired.bridge = 1; S.glass(V(50, 1.6, 34)); S.thud(V(50, 1.6, 34)); P.shake = .5; G.say('구름다리 너머로 불 꺼진 예배당이 보인다.', 3.5); }
    if (live && G.flags.o_out && P.pos.x > 52.6) st.next('CH');
  },
};

// ---------- 4장 ----------
const YARD = [[21.5, 22.5], [20.5, 19.5], [24.5, 28], [13.5, 24.5], [24.5, 8.5], [11, 20]], NAVE = [[48.5, 22.5], [34, 22.5], [40.5, 22.5], [48.5, 18.5], [34.5, 26.5], [48.5, 27]];
const CHAP = {
  init(st, L) {
    const G = st.G, M = mats(), ch = this, root = L.root, F = () => G.flags; ch.L = L;
    st.note('CH', 'n_garden', V(9.5, .01, 21.2), '젖은 메모 읽기'); st.note('CH', 'n_confess', V(34.7, .01, 28.7), '구겨진 종이 읽기'); st.note('CH', 'n_prayer', V(49.7, .01, 24.4), '기도문 읽기'); st.note('CH', 'n_rope', V(51.5, 1.09, 23.1), '종지기의 쪽지 읽기').vis = () => F().c_altar;
    st.item('CH', 'c_cut', 'cutter', V(12.2, .92, 38.4), '절단기 줍기', () => st.after('c_cut')); st.item('CH', 'c_match', 'match', V(47.5, .81, 37.3), '성냥 줍기', () => st.after('c_match')); st.item('CH', 'c_rope', 'key', V(51.5, 1.1, 22), '종탑 열쇠 줍기', () => st.after('c_rope')).vis = () => F().c_altar;
    st.tagItem('CH', 't_mourn', V(26.5, .3, 13.3)); st.tagItem('CH', 't_priest', V(48.7, .81, 37.2));
    // 문을 감은 사슬
    const chain = new THREE.Group(), im = mm({color: 0x55585a, roughness: .45, metalness: .8}); for (let i = 0; i < 13; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.045, .013, 6, 12), im); t.position.set(0, 1.25 - Math.abs(i - 6) * .03 * (i % 3 ? 1 : .6), -.5 + i * .083); t.rotation.set(i % 2 ? 0 : PI / 2, PI / 2, 0); chain.add(t); } chain.add(box(.07, .13, .11, im, 0, 1.0, 0)); chain.position.set(31.38, 0, 22.5); root.add(chain); ch.chain = chain;
    // 촛대 넷
    ch.cd = [[38, 15.6], [47.6, 15.6], [38, 29.4], [44.5, 29.4]].map(([x, z], i) => { const f = flame(); f.position.set(x, 1.35, z); f.visible = false; root.add(f); const o = {x, z, f, fx: L.fixtures.find(q => q.id === 'cd' + i)}; G.addInter({lv: 'CH', p: V(x, 1.25, z), r: 2.2, label: () => `${L.sym[i]} 창문 아래 촛대에 불 켜기`, on: () => !F().c_altar && !(F().c_seq || '').includes(i), use: () => ch.light(st, i)}); return o; });
    // 종 줄
    const rope = new THREE.Group(); rope.add(cyl(.022, 9, mm({color: 0x6a5636, roughness: 1}), 0, 5.5, 0, 6), cyl(.035, .3, mm({color: 0x7a2018, roughness: 1}), 0, 1.15, 0, 8)); rope.position.set(51.5, 0, 10.6); root.add(rope); ch.rope = rope; ch.bellM = new THREE.Mesh(new THREE.LatheGeometry([[.05, 1], [.25, .95], [.34, .6], [.42, .25], [.62, 0], [.58, 0]].map(p => new THREE.Vector2(...p)), 22), mm({color: 0x6a5020, roughness: .4, metalness: .8, side: THREE.DoubleSide})); ch.bellM.position.set(51.5, 9.4, 10.6); root.add(ch.bellM);
    G.addInter({lv: 'CH', p: V(51.5, 1.3, 10.6), r: 2.2, label: () => `종 울리기 (${F().c_bell || 0}/3)`, on: () => (F().c_bell || 0) < 3 && !(ch.pull > 0), use: () => { ch.pull = 2.2; G.P.noise = 13; st.setF('c_bell', (F().c_bell || 0) + 1); }});
    // 제단 뒤 돌문
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({color: 0})); hole.rotation.x = -PI / 2; hole.position.set(54.5, .012, 22.5); root.add(hole); for (let i = 0; i < 4; i++) root.add(box(1, .04, .24, M.stone, 54.5, .02 - i * .001, 22.12 + i * .25)); ch.slab = box(1.02, .22, 1.02, M.stone, 54.5, .11, 22.5); root.add(ch.slab);
    G.addInter({lv: 'CH', p: V(54.4, .3, 22.5), r: 2.2, label: () => (F().c_bell || 0) >= 3 ? '묘실로 내려가기' : '돌문 살펴보기', use: () => { if ((F().c_bell || 0) >= 3) { if (G.lvName === 'CH') st.next('CR'); } else { S.deny(); G.say('바닥의 돌문이다. 굵은 줄이 벽 속으로 이어져 있다. 종탑 쪽이다.', 4); } }});
    G.addInter({lv: 'CH', p: V(25.5, 1.3, 40.9), r: 2.4, label: () => '정문', use: () => { S.rattle(V(25.5, 1, 41)); G.P.noise = 6; G.say('쇠창살 너머로 길이 보인다. 하지만 바깥에서 잠겼다. 다른 길을 찾아야 한다.', 4.5); }});
    G.addInter({lv: 'CH', p: V(44.5, 1, 16.2), r: 2, label: () => '오르간 건반 누르기', use: () => { S.pipe([0, 3, 7][R() * 3 | 0] ? [0, 3, 7] : [0, 1, 6]); G.P.noise = 12; }});
    G.addInter({lv: 'CH', p: V(11.2, 1, 5.9), r: 2, label: () => '연장 뒤지기', on: () => !F().c_cut && !st.fired.shed, use: () => { st.fired.shed = 1; S.rattle(V(11.2, 1, 5.5)); G.say('절단기를 걸어 두던 못만 남아 있다. 온실에 두었다고 했다.', 4); }});
  },
  light(st, i) {
    const G = st.G, F = G.flags; if (!F.c_match) { S.deny(); return G.say('불을 붙일 것이 필요하다.', 2.5); } const s = (F.c_seq || '') + i, o = st.order(), okk = [...s].every((c, k) => +c === o[k]); S.ignite(V(this.cd[i].x, 1.3, this.cd[i].z)); F.c_seq = s; this.sync(st);
    if (!okk) (async () => { await G.wait(.9); S.wind(); G.blackout = .7; G.say('바람이 불어 촛불이 모두 꺼졌다. 차례가 있는 것 같다.', 4); G.flags.c_seq = ''; this.sync(st); st.ask('noise', [this.cd[i].x, this.cd[i].z]); })();
    else { this.got(st, 'c_seq', s, false, true); if (s.length === 4) st.setF('c_altar'); else G.checkpoint('candle'); }
  },
  sync(st) {
    const F = st.G.flags, L = this.L; this.chain.visible = !F.c_chain; if (F.c_chain) L.doors.find(d => d.lock === 'chain').unlocked = 1; if (F.c_tower) L.doors.find(d => d.lock === 'bell').unlocked = 1;
    const s = F.c_altar ? '0123' : F.c_seq || ''; this.cd.forEach((c, i) => { const on = s.includes(i) && !((F.c_bell || 0) >= 3); c.f.visible = on; c.fx.base = on ? 1 : 0; }); const open = (F.c_bell || 0) >= 3; L.g[22][54] = open ? '.' : 'P'; this.open = open; if (open && this.slab.position.x < 54.6) this.slabT ??= 0;
  },
  got(st, k, v, quiet) {
    const G = st.G; if (quiet) return;
    if (k === 'c_chain') { S.rattle(V(31, 1.2, 22.5)); S.thud(V(31, .2, 22.5)); }
    if (k === 'c_seq' && v.length === 2 && !st.fired.organ) { st.fired.organ = 1; (async () => { await G.wait(1.4); S.pipe([0, 3, 7]); await G.wait(1.7); S.pipe([-2, 1, 6]); G.say('오르간이 혼자 울린다.', 3); })(); }
    if (k === 'c_altar') { S.grind(V(51.5, 1, 22.5), 2); G.say('제단이 갈라지며 무언가 드러났다.', 3.5); }
    if (k === 'c_bell') { this.pull = 2.2; S.toll(V(51.5, 6, 10.6)); if (!st.guest && st.mourn.on) { const m = st.mourn; if (/weep|alert|leave|sniff/.test(m.st)) { m.st = 'rise'; m.t = 0; } } if (v >= 3) { this.slabT = 0; (async () => { await G.wait(1.2); S.grind(V(54, .3, 22.5), 3.2); G.say('제단 뒤에서 돌문이 열리는 소리가 났다.', 4); })(); } else if (v === 1) G.say('종소리에 울음이 뚝 그쳤다…', 3.5); }
  },
  enter(st) { const G = st.G; (async () => { await G.wait(.8); G.fade(0, 2.6); await G.wait(1); S.toll(V(51, 9, 11)); G.say('본관 뒤 안뜰로 내려왔다. 눈이 내린다. 어디선가 여자가 운다.', 4.5); await G.wait(5); this.objective(st); })(); st.startMourner(V(21.5, 0, 22.5), YARD); },
  restore(st) { const inn = st.G.flags.c_chain; st.startMourner(V(), inn ? NAVE : YARD); const s = st.weepSpot(9); st.G.C.mourner.obj.position.copy(s); },
  safe(st) { const F = st.G.flags; return F.c_tower ? V(52.5, 0, 15.8) : F.c_chain ? V(33.5, 0, 20.5) : V(3.2, 0, 22.5); },
  objText(st) { const F = st.G.flags; return (F.c_bell || 0) >= 3 ? '제단 뒤 돌문으로 내려가라' : F.c_rope ? '종탑의 종을 세 번 울려라' : F.c_altar ? '제단을 살펴라' : F.c_match ? '기도문의 차례대로 촛불 네 개를 켜라' : F.c_chain ? '예배당을 뒤져라 — 불을 붙일 것이 필요하다' : F.c_cut ? '예배당 문의 사슬을 끊어라' : F.chTry ? '사슬을 끊을 절단기를 찾아라' : '안뜰을 지나 예배당으로 가라'; },
  goals(st) { const F = st.G.flags; if ((F.c_bell || 0) >= 3) return [[54, 22.5]]; if (F.c_rope) return [[51.5, 11]]; if (F.c_altar) return [[51.5, 22.5]]; if (F.c_match) return this.cd.filter((c, i) => !(F.c_seq || '').includes(i)).map(c => [c.x, c.z]).concat(F.n_prayer ? [] : [[49.7, 24.4]]); if (F.c_chain) return [[47.5, 37.3]]; if (F.c_cut) return [[31, 22.5]]; if (F.chTry) return [[12.2, 36]]; return [[31, 22.5]]; },
  bag(st) { const F = st.G.flags, o = []; if (F.c_cut) o.push('절단기'); if (F.c_match) o.push('성냥'); if (F.c_rope) o.push('종탑 열쇠'); return o; },
  lock(st, d) { const G = st.G, F = G.flags, p = V(d.cx, 1, d.cz); if (d.lock === 'chain') { if (F.c_cut) { st.setF('c_chain'); return; } S.rattle(p); G.P.noise = 6; G.say('굵은 사슬이 감겨 있다. 끊을 것이 필요하다.', 3.5); if (!F.chTry) { F.chTry = 1; this.objective(st); } } else { if (F.c_rope) { st.setF('c_tower'); st.openDoor(d); return; } S.rattle(p); G.say('종탑 문이 잠겨 있다.', 2.5); } },
  objective(st) { if (st.ch() === this && !st.going) st.G.objective(this.objText(st), 6); },
  update(st, dt, live) {
    const G = st.G, P = G.P, L = this.L; if (this.pull > 0) { this.pull -= dt; const k = Math.max(0, this.pull / 2.2); this.rope.position.y = -Math.sin((1 - k) * PI * 2) * .35 * k; this.bellM.rotation.z = Math.sin(G.t * 4.5) * .5 * k; }
    for (const c of this.cd) if (c.f.visible) { c.f.scale.set(.1, .2 * (1 + Math.sin(G.t * 13 + c.x) * .12), 1); }
    const tx = this.open ? 53.4 : 54.5; this.slab.position.x += (tx - this.slab.position.x) * Math.min(1, dt * .9); if (this.open) this.slab.position.y = .11;
    const inNave = P.pos.x > 32.5 && P.pos.z > 14.5; if (inNave && G.flags.c_chain && !st.guest && st.mourn.on && st.mourn.spots === YARD) { st.startMourner(V(48.5, 0, 22.5), NAVE); if (live && !st.fired.nave) { st.fired.nave = 1; G.silence = 2; } }
    if (live && !st.fired.booth && G.flags.c_match && far(P.pos, 33, 28.8) < 2.6) { st.fired.booth = 1; S.whisper(V(33, 1.4, 29.4), 3); G.say('고해실 안에서 속삭인다. "…내 딸은… 아직… 숨을 쉽니다…"', 4.5); }
    if (live && this.open && P.pos.x > 53.95 && P.pos.z > 22 && P.pos.z < 23) st.next('CR');
  },
};

// ---------- 5장 ----------
const CR = {
  init(st, L) {
    const G = st.G, M = mats(), ch = this, root = L.root, F = () => G.flags; ch.L = L; ch.dark = 0;
    st.note('CR', 'n_grave', V(5.3, .01, 18.7), '무덤지기의 장부 읽기'); st.note('CR', 'n_spring', V(41, .85, 19.6), '조사서 읽기'); st.note('CR', 'n_last', V(37.6, .8, 26.7), '원장의 기록 읽기'); st.note('CR', 'n_401', V(36.7, .8, 26.8), '새 환자 차트 읽기'); st.tagItem('CR', 't_crawl', V(24.8, .04, 6.9)); st.tagItem('CR', 't_you', V(39.6, .93, 18.6));
    // 화로 여덟
    ch.br = L.def.br.map(([x, z], i) => { const f = flame(); f.position.set(x, .86, z); f.visible = false; root.add(f); const f2 = flame(); f2.position.set(x + .1, .86, z + .06); f2.visible = false; f2.scale.set(.4, .7, 1); root.add(f2); const o = {x, z, f, f2, fx: L.fixtures.find(q => q.id === 'br' + i)}; G.addInter({lv: 'CR', nt: 1, p: V(x, .95, z), r: 2.1, label: () => '화로에 불 붙이기', on: () => !F()['br' + i], use: () => { S.ignite(V(x, 1, z)); st.setF('br' + i); }}); return o; });
    // 석관 넷
    ch.tombs = L.extra.tomb.map((g, i) => { G.addInter({lv: 'CR', p: V(g.position.x, .85, g.position.z + .6), r: 2.1, label: () => `${i + 1}번 석관 열기`, on: () => !F()['tb' + i], use: () => { S.grind(g.position.clone().setY(.8), 1.8); G.P.noise = 10; st.setF('tb' + i); }}); return g; });
    const seal = (k, p, vis) => { const it = st.item('CR', k, 'seal', p, '돌 인장 줍기', () => st.after(k)); it.vis = vis; return it; };
    ch.sA = seal('s_a', V(0, .72, 3.6), () => F()['tb' + st.tomb()]); seal('s_b', V(21.5, 1.12, 2.32), () => ch.niche(F())); seal('s_c', V(21.5, .05, 35), () => F().v0 && F().v1);
    // 해골 벽 가운데의 돌판(화로 세 개를 켜면 내려간다)
    root.add(box(.9, 1.0, .06, mm({color: 0x020202, roughness: 1}), 21.5, 1.4, 2.04), box(.9, .06, .3, M.stoneD, 21.5, 1.05, 2.2)); ch.plate = box(.96, 1.05, .1, M.stoneD, 21.5, 1.5, 2.32); root.add(ch.plate); G.addInter({lv: 'CR', p: V(21.5, 1.4, 2.4), r: 2, label: () => '불꽃 세 개가 새겨진 돌판', on: () => !ch.niche(F()), use: () => G.say('돌판에 불꽃 세 개가 새겨져 있다. 납골당의 화로를 모두 켜야 할까.', 4)});
    // 밸브 둘
    ch.valves = L.extra.valve.map((g, i) => { const p = V(g.position.x + (i ? .3 : -.3), 1.15, g.position.z); G.addInter({lv: 'CR', p, r: 2, label: () => '배수 밸브 돌리기', on: () => !F()['v' + i], use: () => { S.creak(p, 1.6); G.P.noise = 9; st.setF('v' + i); }}); return g.userData.wheel; });
    // 봉인된 문에 새겨진 자리 셋
    ch.marks = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .04, 16), M.stoneD); m.rotation.z = PI / 2; m.position.set(33.97, 1.75, 18.6 - .25 + i * .0); m.position.set(33.96, 1.2 + i * .32, 18.75); root.add(m); return m; });
    // 하연과 기계
    ch.chair = V(45.1, 0, 21); G.addInter({lv: 'CR', p: V(46.7, 1.25, 23.5), r: 2.3, label: () => '생명 유지 장치', on: () => !F().x_off, use: () => ch.machine(st)}); G.addInter({lv: 'CR', p: V(45.1, 1, 21), r: 2, label: () => '휠체어의 여자', use: () => G.say(F().x_off ? '편안히 잠든 얼굴이다.' : '입술이 달싹인다. "…이제… 그만…"', 4)});
    { const g = new THREE.Group(); g.add(box(.08, .5, .3, M.steel, 0, 0, 0)); const l = box(.3, .06, .06, M.redGlow, -.16, 0, 0); l.rotation.z = .7; g.add(l); g.position.set(48.93, 1.3, 21.4); root.add(g); ch.lever = l; G.addInter({lv: 'CR', p: V(48.7, 1.3, 21.4), r: 2, label: () => '비상 통로 레버 내리기', on: () => !F().x_gate, use: () => ch.pullLever(st)}); }
    ch.life = L.fixtures.find(f => f.id === 'life'); ch.tk = L.fixtures.filter(f => f.id === 'tk');
  },
  niche(F) { return !!(F.br3 && F.br4 && F.br5); },
  async machine(st) { const G = st.G; const v = await G.choose('생명 유지 장치', [['off', '기계를 멈춘다'], ['no', '그대로 둔다']], '23년 동안 한 번도 꺼진 적이 없는 기계다. 멈추면 하연도, 이어진 모두도 잠든다. 되돌릴 수 없다.'); if (v === 'off' && !G.flags.x_off) st.setF('x_off'); },
  async pullLever(st) { const G = st.G; if (!G.flags.x_off) { const v = await G.choose('비상 통로', [['go', '이대로 달아난다'], ['no', '아직 남는다']], '기계는 아직 돌고 있다. 레버를 내리면 경보가 울리고 모두 깨어난다.'); if (v !== 'go') return; } if (!G.flags.x_gate) st.setF('x_gate'); },
  sync(st) {
    const G = st.G, F = G.flags, L = this.L; this.br.forEach((b, i) => { b.f.visible = b.f2.visible = !!F['br' + i]; b.fx.base = F['br' + i] ? 1 : 0; }); this.sA.m.position.x = this.tombs[st.tomb()].position.x; this.sA.m.position.z = 3.2; this.sA.inter.p.copy(this.sA.m.position).setY(.85); this.marks.forEach((m, i) => { m.material = F.s_door || F['s_' + 'abc'[i]] ? mm({color: 0xb89a4a, roughness: .3, metalness: .7, emissive: 0x3a2a08}) : mats().stoneD; });
    if (F.s_door) L.doors.find(d => d.lock === 'seal').unlocked = 1; if (F.x_gate) L.doors.find(d => d.lock === 'exit').unlocked = 1; this.life.base = F.x_off ? 0 : .8; this.dark = F.x_off || F.x_gate ? 1 : 0; for (const t of this.tk) t.base = F.x_off ? .15 : .8; this.lever.rotation.z = F.x_gate ? -.7 : .7; const p = G.C.patient; if (p && G.lvName === 'CR') { p.obj.position.copy(this.chair); p.obj.rotation.set(0, -PI / 2 - .3, 0); p.obj.visible = true; p.pose.headUp = F.x_off ? -.2 : .15; p.lookW = 0; }
  },
  got(st, k, v, quiet, mine) {
    const G = st.G, F = G.flags; if (quiet) return;
    if (/^tb/.test(k) && +k[2] !== st.tomb()) { const g = this.tombs[+k[2]]; (async () => { await G.wait(1.7); if (far(G.P.pos, g.position.x, g.position.z) < 4) { S.knock(g.position.clone(), 4); G.say('비어 있다. 안쪽에서 무언가 뚜껑을 두드렸다…', 3.5); } st.wakeC(); })(); }
    if (/^br[345]/.test(k) && this.niche(F)) { S.grind(V(21.5, 1.4, 2.3), 2.6); G.say('해골 벽의 돌판이 내려간다.', 3.5); }
    if (/^v\d/.test(k)) { if (F.v0 && F.v1) { S.drain(V(21.5, .3, 35)); G.say('물이 빠지는 소리가 울린다.', 3.5); } else G.say('물이 조금 줄었다. 밸브가 하나 더 있다.', 3.5); }
    if (k === 's_door') S.grind(V(34, 1, 19.5), 3);
    if (k === 'x_off') { S.flat(); G.silence = 8; st.crawl.on = false; if (G.C.crawler) G.C.crawler.obj.visible = false; (async () => { await G.wait(4.6); S.breath(V(45.1, 1.2, 21), 1.2); G.say('"…고마워."', 4); await G.wait(4.5); G.say('건물 전체가 조용해졌다.', 4); })(); }
    if (k === 'x_gate' && !F.x_off) { S.alarm(12); G.blackout = .8; G.objective('바깥문까지 달려라!', 7); (async () => { await G.wait(2.6); if (G.lvName !== 'CR' || G.state === 'end') return; st.X.scream(V(36, 2, 19.5), 2); st.startHunt(V(36, 0, 19.5), 'chase', 3.1); st.hunt.known = true; st.hunt.hunt5 = 1; })(); }
    if (k === 'x_gate' && F.x_off) { S.creak(V(49, 1, 19.5), 1.6); this.sleepers(st); }
  },
  // 기계를 멈춘 뒤: 통로에 서서 잠든 이들
  sleepers(st) { const C = st.G.C; for (const [k, x, z, r] of [['long', 55.4, 12.5, -PI / 2], ['nurse', 45, 5.35, 0], ['ceil', 38.5, 6.7, PI]]) { const c = C[k]; if (!c || k === 'long' && st.hunt.on) continue; c.obj.position.set(x, 0, z); c.obj.rotation.set(0, r, 0); c.obj.visible = true; c.play(k === 'long' ? 'Zombie_Idle_Loop' : 'Idle_Loop', 0, .12); c.lookW = 0; c.pose.calm = 1; c.pose.noStut = 1; c.pose.twist = 0; c.pose.lean = k === 'long' ? .3 : 0; c.pose.sleep = 1; } this.slept = 1; },
  enter(st) { const G = st.G; (async () => { await G.wait(1); G.fade(0, 2.8); await G.wait(1.4); G.say('돌문이 머리 위에서 닫혔다. 젖은 흙냄새가 난다.', 4); await G.wait(4.5); this.objective(st); })(); this.eyes = 1; st.startCrawler(V(13.5, 0, 20), 14); st.crawl.st = 'creep'; },
  restore(st) { const F = st.G.flags; this.slept = 0; if (F.x_off) { if (F.x_gate) this.sleepers(st); return; } st.startCrawler(st.farCell(12), 8); if (F.x_gate) { st.startHunt(V(36, 0, 19.5), 'chase', 3.1); st.hunt.known = true; } },
  safe(st) { const F = st.G.flags; return F.x_gate ? V(50.6, 0, 20) : F.s_door ? V(36.5, 0, 20) : V(4.6, 0, 20); },
  objText(st) { const F = st.G.flags, n = ['s_a', 's_b', 's_c'].filter(k => F[k]).length; return F.x_gate ? (F.x_off ? '바깥문으로 나가라' : '바깥문까지 달려라!') : F.x_off ? '비상 통로의 레버를 내려라' : F.s_door ? '연구실을 살펴보고, 나갈 길을 정하라' : n >= 3 ? '봉인된 철문에 인장을 끼워라' : `돌 인장 세 개를 찾아라 (${n}/3)`; },
  goals(st) { const F = st.G.flags, r = []; if (F.x_gate) return [[31, 15.5]]; if (F.s_door) return [...(F.x_off ? [] : [[46.4, 23.5]]), [48.6, 21.4]]; if (F.s_a && F.s_b && F.s_c) return [[33.5, 19.5]]; if (!F.s_a) r.push(F.n_grave || F.tbKnown ? [this.tombs[st.tomb()].position.x, 4.2] : [5.3, 18.7]); if (!F.s_b) { if (this.niche(F)) r.push([21.5, 2.6]); else for (const i of [3, 4, 5]) if (!F['br' + i]) r.push([this.br[i].x, this.br[i].z]); } if (!F.s_c) { if (F.v0 && F.v1) r.push([21.5, 35]); else [[29.4, 36], [9.5, 27]].forEach((p, i) => F['v' + i] || r.push(p)); } return r; },
  bag(st) { const F = st.G.flags, n = ['s_a', 's_b', 's_c'].filter(k => F[k]).length; return ['성냥', ...(n && !F.s_door ? [`돌 인장 ${n}개`] : [])]; },
  lock(st, d) { const G = st.G, F = G.flags, p = V(d.cx, 1, d.cz); if (d.lock === 'seal') { if (F.s_a && F.s_b && F.s_c) { st.setF('s_door'); st.openDoor(d); return; } S.rattle(p); const n = ['s_a', 's_b', 's_c'].filter(k => F[k]).length; G.say(`둥근 자리가 세 개 파여 있다. 돌 인장이 필요하다. (${n}/3)`, 4); } else { S.rattle(p); G.say('비상 통로다. 옆의 레버로 여는 것 같다.', 3); } },
  objective(st) { if (st.ch() === this && !st.going) st.G.objective(this.objText(st), 6); },
  update(st, dt, live) {
    const G = st.G, P = G.P, F = G.flags, L = this.L, k = Math.min(1, dt * 1.4);
    for (const b of this.br) if (b.f.visible) { const t = G.t * 9 + b.x; b.f.scale.set(.62 + Math.sin(t) * .05, 1.05 + Math.sin(t * 1.3) * .14, 1); }
    this.tombs.forEach((g, i) => { const l = g.userData.lid; l.position.x += ((F['tb' + i] ? .62 : 0) - l.position.x) * k; l.rotation.z += ((F['tb' + i] ? -.18 : 0) - l.rotation.z) * k; }); this.plate.position.y += ((this.niche(F) ? .45 : 1.5) - this.plate.position.y) * k; this.plate.position.z += ((this.niche(F) ? 2.5 : 2.32) - this.plate.position.z) * k;
    L.water.position.y += ((F.v0 && F.v1 ? -.06 : F.v0 || F.v1 ? .24 : .34) - L.water.position.y) * Math.min(1, dt * .5); this.valves.forEach((w, i) => { w.rotation.z += ((F['v' + i] ? 9 : 0) - w.rotation.z) * Math.min(1, dt * 1.2); });
    if (!F.x_off && F.s_door && far(P.pos, 45, 21) < 12) { this.hb = (this.hb || 0) - dt; if (this.hb < 0) { this.hb = 1.15; S.peep(V(46.7, 1.2, 23.5)); } }
    const pt = G.C.patient; if (pt?.obj.visible && !F.x_off) { const d = far(P.pos, 45.1, 21); pt.look = P.cam; pt.lookW += ((d < 5 ? .7 : 0) - pt.lookW) * k; if (live && d < 5.5 && !st.fired.hay) { st.fired.hay = 1; G.silence = 3; S.squeak(V(45.1, .5, 21)); G.say('403호의 환자다. 관과 전선이 기계로 이어져 있다.', 4.5); } }
    if (live && F.x_gate && P.pos.z > 14.6 && P.pos.x < 32 && P.pos.x > 30 && !st.ended) st.finish();
    if (this.slept) for (const q of ['long', 'nurse', 'ceil']) { const c = G.C[q]; if (c.obj.visible && !c.said && far(P.pos, c.obj.position.x, c.obj.position.z) < 2.4) { c.said = 1; S.whisper(c.obj.position.clone().setY(1.6), 1.4); } }
  },
};
export const CHAPTERS = {OR, CH: CHAP, CR};
export const CAST = {OR: ['surgeon'], CH: ['mourner'], CR: ['crawler', 'patient', 'long']};
export const PRESET = {F4: {}, B1: {torch: 1, knowChart: 1, chart: 1, patient: 1, office: 1, key: 1, chase: 1}, get OR() { return {...this.B1, f_boiler: 1, f_laundry: 1, f_morgue: 1, drawer: 1, rise: 1, power: 1, slots: 3}; }, get CH() { return {...this.OR, o_out: 1, o_iron: 1, o_lamp: 1}; }, get CR() { return {...this.CH, c_match: 1, c_bell: 3, c_altar: 1, c_chain: 1, c_seq: '0123'}; }};
