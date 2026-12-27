// 이야기와 괴물: 목표, 물건, 문, 깜짝 장면, 키다리의 사냥, 환자의 다가옴, 천장의 여자
import * as THREE from 'three';
import {PROPS, mats, box, cyl, mm, mp, paperTex} from './level.js';
import {S} from './audio.js';
import {BEASTS} from './beasts.js';
import {CHAPTERS, CAST, PRESET, ORGAN, shuffle} from './chapters.js';
import {TAGS} from './book.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const R = Math.random;
export class Story {
  constructor(G) { this.G = G; this.co = G.coop; this.guest = false; this.hold = {}; this.remote = {}; this.chs = {}; this.surg = {on: false}; this.mourn = {on: false}; this.crawl = {on: false}; this.X = new Proxy({}, {get: (_, n) => (...a) => this.co.snd(n, ...a)}); this.items = []; this.frust = new THREE.Frustum(); this.pm = new THREE.Matrix4(); }

  // ---------- 물건 모형 ----------
  mesh(kind) {
    const M = mats(), g = new THREE.Group();
    if (kind === 'torch') { const b = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, .24, 12), M.steel); b.rotation.z = Math.PI / 2; const h = new THREE.Mesh(new THREE.CylinderGeometry(.04, .03, .05, 12), M.steel); h.rotation.z = Math.PI / 2; h.position.x = .14; g.add(b, h); }
    else if (kind === 'note' || kind === 'chart') { const t = paperTex(kind === 'chart' ? ['환자 차트 — 403호', '', '이름: (지워짐)', '진단: (지워짐)', '', '투약 기록', '…', '', '원장 메모:', `  ${this.code}`] : ['…', '', '……', '', '…']); const p = new THREE.Mesh(new THREE.PlaneGeometry(.21, .28), new THREE.MeshStandardMaterial({map: t, roughness: .9, side: THREE.DoubleSide})); p.rotation.x = -Math.PI / 2; p.position.y = .004; g.add(p); if (kind === 'chart') { const cb = box(.24, .01, .32, M.wood, 0, 0, 0); g.add(cb); p.position.y = .007; } }
    else if (kind === 'key') { const r = new THREE.Mesh(new THREE.TorusGeometry(.018, .005, 6, 14), M.metal); r.rotation.x = Math.PI / 2; const s = box(.07, .006, .012, M.metal, .045, 0, 0); g.add(r, s); const tag = box(.05, .003, .03, new THREE.MeshStandardMaterial({color: 0x992211}), -.04, 0, 0); g.add(tag); }
    else if (kind === 'fuse') { const b = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .1, 10), new THREE.MeshStandardMaterial({color: 0xc8b070, roughness: .3, metalness: .2, emissive: 0x442200, emissiveIntensity: .4})); b.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .02, 10), M.steel); c.rotation.z = Math.PI / 2; c.position.x = s * .055; g.add(c); } g.add(b); }
    else if (kind === 'tag') { g.add(box(.09, .006, .045, mm({color: 0xd8d2bc, roughness: .7, emissive: 0x3a3628}), 0, 0, 0), box(.07, .008, .008, M.dark, 0, .001, -.008), box(.05, .008, .006, M.redGlow, 0, .001, .01)); const r = new THREE.Mesh(new THREE.TorusGeometry(.05, .004, 5, 20), M.rubber || M.dark); r.rotation.x = Math.PI / 2; r.position.x = -.09; g.add(r); g.scale.setScalar(1.35); }
    else if (/^jar/.test(kind)) { const k = +kind[3], fl = mm({color: [0x7a1a14, 0xd8d0b8, 0x9a4a44, 0xb0917a][k], roughness: .35}); const gl = cyl(.075, .2, mp({color: 0x9ac0a8, roughness: .05, transparent: true, opacity: .32, depthWrite: false}), 0, .1, 0, 16); g.add(cyl(.08, .025, M.steel, 0, .21, 0, 16)); const sp = (r, x, y, z, sc) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), fl); q.position.set(x, y, z); if (sc) q.scale.set(...sc); g.add(q); return q; };
      if (k === 0) { sp(.042, 0, .1, 0, [1, 1.25, .9]); sp(.014, .015, .155, 0, [1, 2, 1]); } else if (k === 1) for (const x of [-.026, .026]) { sp(.026, x, .07 + x * .4, 0); const ir = new THREE.Mesh(new THREE.SphereGeometry(.012, 8, 6), mm({color: 0x1a2a3a, roughness: .2})); ir.position.set(x, .07 + x * .4, .02); g.add(ir); } else if (k === 2) { sp(.03, -.03, .09, 0, [.9, 1.9, .9]); sp(.03, .03, .09, 0, [.9, 1.9, .9]); sp(.01, 0, .155, 0, [1, 2, 1]); } else { sp(.028, 0, .06, 0, [1.1, 1.3, .5]); for (let i = 0; i < 4; i++) sp(.008, -.024 + i * .016, .115 + (i % 3 ? .008 : 0), 0, [1, 4, 1]); sp(.008, .036, .075, 0, [1, 2.6, 1]).rotation.z = -.7; } gl.castShadow = false; g.add(gl); }
    else if (kind === 'seal') { g.add(cyl(.075, .035, mm({color: 0xb89a4a, roughness: .35, metalness: .65, emissive: 0x2a1f06}), 0, .018, 0, 20)); const r = new THREE.Mesh(new THREE.TorusGeometry(.045, .008, 6, 18), M.dark); r.rotation.x = Math.PI / 2; r.position.y = .036; g.add(r); }
    else if (kind === 'cutter') { for (const q of [-1, 1]) { const h = box(.45, .025, .03, mm({color: 0x9a2418, roughness: .6}), -.12, 0, q * .05); h.rotation.y = q * .16; const b = box(.12, .03, .035, M.steel, .15, 0, -q * .012); b.rotation.y = -q * .12; g.add(h, b); } }
    else if (kind === 'match') g.add(box(.075, .025, .05, mm({color: 0xb0402a, roughness: .8, emissive: 0x200804}), 0, .012, 0), box(.076, .012, .044, mm({color: 0xd8c8a0, roughness: .9}), .008, .012, 0));
    g.traverse(m => { if (m.isMesh && m.castShadow !== false) m.castShadow = !m.material.transparent; }); return g;
  }
  item(lv, key, kind, p, label, onTake) {
    const G = this.G, m = this.mesh(kind); m.position.copy(p); m.rotation.y = R() * 3; G.LV[lv].root.add(m);
    const it = {key, m, lv}; it.inter = G.addInter({lv, p: p.clone().add(V(0, .05, 0)), r: 2.1, label: () => label, on: () => !G.flags[key] && (!it.vis || it.vis()), use: () => { G.flags[key] = 1; m.visible = false; S.pickup(); G.P.noise = Math.max(G.P.noise, 4); onTake && onTake(); }});
    this.items.push(it); return it;
  }
  // 문서: 수첩에 남는다
  note(lv, key, p, label, then, kind = 'note') { return this.item(lv, key, kind, p, label, () => { const G = this.G; G.book.note(key); G.note(G.book.text(key)).then(() => then && then()); }); }
  tagItem(lv, key, p) { return this.item(lv, key, 'tag', p, '이름표 줍기', () => this.tagGot(key)); }
  tagGot(key) { const G = this.G; G.book.tag(key); G.say(`이름표 — ${TAGS[key][0]}  (${G.book.count('t')}/10)`, 4); if (/OR|CH|CR/.test(G.lvName)) G.checkpoint(key); }
  // 판마다 달라지는 답(비밀번호에서 뽑으니 같이 하는 친구와 같다)
  organIdx(i) { return shuffle(this.code, 1, 3)[i]; } organ(i) { return ORGAN[this.organIdx(i)]; } order() { return shuffle(this.code, 2, 4); } tomb() { return shuffle(this.code, 3, 4)[0]; }
  // ---------- 새 장 ----------
  ch() { return this.chs[this.G.lvName]; }
  cast(lv) { return CAST[lv] || []; }
  initLv(lv) { if (this.chs[lv] || !CHAPTERS[lv]) return; this.setupDoors([lv]); this.setupHides(lv); this.chs[lv] = CHAPTERS[lv]; CHAPTERS[lv].init(this, this.G.LV[lv]); for (const it of this.items) if (it.lv === lv) it.m.visible = !this.G.flags[it.key] && (!it.vis || it.vis()); CHAPTERS[lv].sync(this); }
  setF(k, v = 1) { this.G.flags[k] = v; this.after(k, v); }
  // 깃발이 선 뒤에 할 일: 모습 맞추기 → 사건 → 목표 → 저장
  after(k, v = 1, quiet, theirs) { const G = this.G, c = this.ch(); if (!c) return; c.sync(this); c.got(this, k, v, quiet, !theirs); for (const it of this.items) if (it.lv === G.lvName && it.vis) it.m.visible = !G.flags[it.key] && !!it.vis(); if (quiet) return; const t = c.objText(this); if (t !== G.curObj) G.objective(t, 6); G.checkpoint(k); }
  // 괴물에게 닿는 일은 방장에게 맡긴다
  ask(k, a) { if (this.guest) this.co.ev('ask', [k, a]); else this.doAsk(k, a); }
  doAsk(k, a) {
    const c = this.ch(), near = p => Math.hypot(p.x - a[0], p.z - a[1]);
    if (k === 'bell' && c?.bells?.[a]) { const b = c.bells[a]; this.ringBell(a); this.co.ev('bell', a); this.X.callbell(V(b.x, 1.35, b.z)); this.callSurgeon(V(b.x, 0, b.z)); }
    else if (k === 'noise') { if (this.surg.on) this.callSurgeon(V(a[0], 0, a[1] < 24 && Math.abs(a[0] - 23.5) < 1 ? a[1] + 2 : a[1])); const m = this.mourn; if (m.on && /weep|alert|leave/.test(m.st) && near(this.G.C.mourner.obj.position) < 26) { m.st = 'rise'; m.t = 0; } this.wakeC(); }
    else if (k === 'stamp') this.G.night.stamp();
  }
  start0(lv) { return lv === 'CH' ? V(26, 0, 19.6) : lv === 'CR' ? V(21.5, 0, 20) : lv === 'F4' ? V(4.5, 0, 12.5) : lv === 'B1' ? V(43.5, 0, 9) : null; }
  ringBell(i) { const b = this.ch()?.bells?.[i]; if (b) b.t = 5.4; }
  wakeC() { const w = this.crawl; if (!this.guest && w.on && /creep|stalk/.test(w.st)) { w.st = 'stalk'; w.t = 0; w.path = []; } }
  wade(x, z) { const L = this.G.lv, F = this.G.flags; return !!(L.def.flood && !(F.v0 && F.v1) && L.def.flood(Math.floor(x), Math.floor(z))); }
  bag() { const G = this.G, o = []; if (G.inv.torch && !G.run.dark) o.push('손전등'); const c = this.ch(); if (c) return o.concat(c.bag(this)); if (G.lvName === 'F4' && G.inv.key) o.push('계단 열쇠'); if (G.lvName === 'B1' && G.inv.fuse > this.slotsOn) o.push(`퓨즈 ${G.inv.fuse - this.slotsOn}개`); return o; }
  tip(who) { return {long: '키다리는 소리와 빛을 따라온다. 불을 끄고 앉아서 걷고, 쫓기면 사물함에 숨는다.', patient: '환자는 보고 있으면 움직이지 못한다. 눈을 떼지 말고 뒷걸음질 친다.', nurse: '간호사는 빛을 비추면 달려든다. 쫓기면 손전등을 끈다.', surgeon: '집도의는 뛰지 않지만 끝까지 따라온다. 벽의 호출 벨을 누르면 그리로 간다.', mourner: '우는 여자는 소리에 깬다. 앉아서 걷고, 달려오면 그 자리에 멈춰 선다.', crawler: '기는 자는 빛을 싫어한다. 손전등을 비추거나 켜진 화로 곁에 선다.'}[who] || ''; }
  safe() { const c = this.ch(); return c ? c.safe(this) : V(this.G.lv.def.spawn.x, 0, this.G.lv.def.spawn.z); }
  hideAll() { const G = this.G; this.clearPeek(); for (const k of ['hunt', 'angel', 'nurse', 'surg', 'mourn', 'crawl']) this[k].on = false; for (const k in G.C) { const c = G.C[k]; c.obj.visible = false; c.obj.position.y = 0; c.lookW = 0; Object.assign(c.pose, {lean: 0, kneel: 0, reach: 0, saw: 0}); } this.scene = this.sc2 = this.lockPlan = null; this.hold = {}; this.remote = {}; this.chasing = false; G.tension = 0; }
  // 다음 장으로: 까맣게 가린 사이에 짓고 들어간다
  next(lv, remote) {
    const G = this.G; if (this.going || G.lvName === lv) return; this.going = 1; if (!remote) this.co.ev('next', lv); if (this.co.on) G.coopAwake(); G.P.frozen = true;
    (async () => { G.fade(1, .7); await G.wait(.9); this.hideAll(); this.arrive(lv); })();
  }
  arrive(lv) { const G = this.G; G.blackout = 0; G.silence = 0; G.goto(lv); this.chs[lv].sync(this); G.P.torch = G.P.hasTorch = !G.run.dark; G.P.frozen = false; this.going = 0; this.riding = 0; G.grace = 3; G.objective(this.chs[lv].objText(this), .01); G.checkpoint('enter'); this.chs[lv].enter(this); }
  // 장 고르기로 시작
  startAt(lv) {
    const G = this.G; G.flags = {...PRESET[lv]}; G.inv = {torch: 1, key: 1, fuse: lv === 'B1' ? 0 : 3}; G.playT = 0; G.deaths = 0; G.flags.torch = 1; G.powerOn = G.flags.power ? 1 : 0; G.fade(1, .01); this.hideAll(); for (const it of this.items) it.m.visible = !G.flags[it.key] && !(it.key === 'f_morgue') && (!it.vis || it.vis()); G.P.hasTorch = G.P.torch = !G.run.dark;
    if (lv === 'B1') { G.setLevel('F4'); this.going = 0; this.descend(true); } else this.arrive(lv);
  }
  // 이야기의 끝: 새벽 안뜰
  finish(end, remote) {
    const G = this.G; if (this.ended) return; this.ended = 1; end ||= G.flags.x_off ? (G.book.count('t') >= 10 ? 'c' : 'b') : 'a'; if (!remote) this.co.ev('end', end); if (this.co.on) G.coopAwake(); G.P.frozen = true; const pt = G.playT; S.creak(V(31, 1, 17), 1.6);
    (async () => {
      G.fade(1, 1.4); await G.wait(1.7); this.hideAll(); G.P.torch = false; G.goto('CH', V(25.5, 0, 38.9), 0); G.dawn = 1; G.sunK = 1; G.scene.fog.color.set(end === 'a' ? 0x3a4458 : 0x6a6a74); G.scene.background.set(end === 'a' ? 0x3a4458 : 0x6a6a74); G.scene.fog.density = .03; G.hemiSet(end === 'a' ? 0x93a8cc : 0xffd9b0, end === 'a' ? 1.0 : 1.5); G.P.pitch = .06; G.fade(0, 3); S.wind();
      const C = G.C, put = (k, x, z, a, sp = .15) => { const c = G.needC(k); c.obj.position.set(x, 0, z); c.obj.rotation.set(0, 0, 0); c.obj.visible = true; c.play(a, 0, sp); c.pose.calm = 1; c.pose.noStut = 1; c.pose.twist = 0; c.lookW = 0; return c; };
      if (end === 'a') { await G.wait(2); G.say('문이 등 뒤에서 닫혔다. 날이 밝는다.', 3.5); await G.wait(2.5); put('long', 24.4, 28.2, 'Zombie_Idle_Loop', .5).lookW = 1; C.long.look = G.cam.position; await G.wait(2.4); G.say('…아무도 따라오지 않는다.', 3); await G.wait(3); }
      else { put('long', 23.6, 31.5, 'Zombie_Idle_Loop', .2); put('nurse', 25.6, 32.4, 'Idle_Loop', .2); put('surgeon', 24.5, 30.2, 'Idle_Loop', .2); if (end === 'c') { put('mourner', 22.4, 32.6, 'Idle_Loop', .2); C.mourner.pose.kneel = 0; } await G.wait(2.6); G.say(end === 'c' ? '이름을 하나씩 불렀다. 한 사람씩 고개를 들었다.' : '모두 문 앞까지 나와 서 있다. 아무도 울지 않는다.', 4.5); await G.wait(5); S.toll(V(51, 12, 11)); G.fade(1, .5); await G.wait(.7); this.hideAll(); G.fade(0, 1.4); await G.wait(1.2); G.say('눈 위에 발자국만 남았다.', 3.5); await G.wait(3.6); }
      G.fade(1, 2); await G.wait(2.1); G.playT = pt; G.win(end);
    })();
  }

  init() {
    const G = this.G, F = G.LV.F4, B = G.LV.B1;
    this.code = String(1000 + Math.floor(R() * 9000));
    this.setupDoors();
    // ---- 4층 ----
    this.note('F4', 'n_rules', V(3.2, .01, 8.6), '쪽지 읽기');
    this.note('F4', 'n_nurse', V(36.2, .8, 8.1), '간호 일지 읽기', () => { G.flags.knowChart = 1; this.gotFlag('knowChart'); });
    this.note('F4', 'chart', V(18.6, .75, 3.6), '환자 차트 보기', () => this.patientBehind(), 'chart');
    this.note('F4', 'n_visit', V(3.2, .01, 18.4), '면회 기록 읽기'); this.tagItem('F4', 't_long', V(12.3, .02, 19.4)); this.tagItem('F4', 't_pat', V(20.6, .02, 6.6));
    this.item('F4', 'key', 'key', V(28.6, .8, 19.8), '열쇠 줍기', () => { G.inv.key = 1; this.chaseF4(); });
    // 간호사실 전화
    { const M = mats(), ph = new THREE.Group(); ph.add(box(.2, .06, .16, M.dark, 0, .03, 0), box(.24, .05, .06, M.dark, 0, .085, -.04)); ph.position.set(38.4, .79, 8.0); F.root.add(ph); this.phone = ph;
      G.addInter({lv: 'F4', p: V(38.4, .9, 8.0), r: 2, label: () => '전화 받기', on: () => this.ringing, use: () => this.answerPhone()}); }
    G.addInter({lv: 'F4', p: V(1.05, 1.3, 12.5), r: 2, label: () => '엘리베이터 버튼', use: () => { S.deny(); G.say('불이 들어오지 않는다. 전기가 끊겼다.'); }});
    // 멈춘 엘리베이터 문(장식)
    { const M = mats(); for (const s of [-1, 1]) F.root.add(box(.04, 2.2, .7, M.steel, 1.02, 1.1, 12.5 + s * .36)); F.root.add(box(.06, .12, .08, M.dark, 1.03, 1.3, 13.3)); }
    // ---- 지하 ----
    this.note('B1', 'n_b1', V(44.5, .01, 5.6), '쪽지 읽기', () => G.objective(`퓨즈 세 개를 찾아라 (${G.inv.fuse || 0}/3)`));
    this.note('B1', 'n_diary', V(40.3, .8, 27.8), '원장 일기 읽기'); this.note('B1', 'n_guard', V(17.4, .01, 15.2), '경비 일지 읽기'); this.tagItem('B1', 't_nurse', V(6.3, .5, 15.5)); this.tagItem('B1', 't_ceil', V(36.4, .02, 28));
    const fuse = () => { G.inv.fuse = this.fuses(); G.objective(G.inv.fuse >= 3 ? '발전기실로 가라' : `퓨즈 세 개를 찾아라 (${G.inv.fuse}/3)`); G.checkpoint('fuse'); };
    this.item('B1', 'f_boiler', 'fuse', V(37.6, .03, 5.2), '퓨즈 줍기', fuse);
    this.item('B1', 'f_laundry', 'fuse', V(4.4, 1.22, 25), '퓨즈 줍기', () => { fuse(); this.ceilDrop(); });
    this.item('B1', 'f_morgue', 'fuse', V(8 + (2 - 5 + .5) * .65 * 0 + 6.33, 1.25, 1.65), '퓨즈 줍기', () => { fuse(); this.morgueRise(); });
    this.items.at(-1).m.visible = false; this.items.at(-1).inter.on = () => !G.flags.f_morgue && G.flags.drawer;
    // 영안실 서랍: 3번 서랍(한가운데 위)만 열린다
    B.root.updateMatrixWorld(true); F.root.updateMatrixWorld(true);
    const mg = B.extra.morgue[0], drw = mg.userData.drawers; this.drawer = drw[3 * 7 + 1]; // 8번째 칸 가운데 줄
    { const d = this.drawer, wp = d.getWorldPosition(V()); const M = mats(); const tray = new THREE.Group(); tray.add(box(.56, .03, 1.7, M.steel, 0, -.27, -.85)); const sh = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), M.cloth); sh.scale.set(1, .5, 3.6); sh.position.set(0, -.18, -.85); tray.add(sh); const hand = new THREE.Mesh(new THREE.CylinderGeometry(.02, .015, .18, 6), new THREE.MeshStandardMaterial({color: 0x8a8a80, roughness: .5})); hand.position.set(.2, -.2, -.25); hand.rotation.x = 1.2; tray.add(hand); d.add(tray);
      const f = this.items.find(i => i.key === 'f_morgue'); f.m.position.set(wp.x + .2, wp.y - .03, wp.z + .55); f.inter.p.copy(f.m.position);
      const tag = box(.12, .06, .005, new THREE.MeshStandardMaterial({color: 0x8a1a10}), 0, .24, .055); d.add(tag);
      G.addInter({lv: 'B1', p: wp.clone().add(V(0, 0, .1)), r: 2, label: () => '3번 서랍 열기', on: () => !G.flags.drawer, use: () => { G.flags.drawer = 1; S.creak(wp, 1.4); this.gotFlag('drawer'); }});
      for (const o of drw) if (o !== d) { const p = o.getWorldPosition(V()); G.addInter({lv: 'B1', p: p.add(V(0, 0, .1)), r: 1.6, label: () => '서랍', use: () => { S.rattle(p); G.say('녹이 슬어 열리지 않는다.', 2); }}); } }
    // 사물함: 숨기
    this.setupHides('B1');
    // 발전기
    const gen = B.extra.generator[0], gp = gen.position;
    this.gen = gen; this.slotsOn = 0;
    G.addInter({lv: 'B1', p: V(gp.x - .7, 1.0, gp.z + .8), r: 2.2, label: () => (G.inv.fuse || 0) > this.slotsOn ? '퓨즈 끼우기' : this.slotsOn >= 3 ? '퓨즈가 모두 끼워졌다' : `빈 퓨즈 자리 (${this.slotsOn}/3)`, use: () => { if ((G.inv.fuse || 0) > this.slotsOn) { this.fillSlots(G.inv.fuse); G.flags.slots = this.slotsOn; S.beep(1); G.P.noise = 6; if (this.slotsOn >= 3) G.objective('레버를 내려라'); } else S.deny(); }});
    G.addInter({lv: 'B1', p: V(gp.x + .4, 1.2, gp.z + .8), r: 2.2, label: () => '레버 내리기', on: () => this.slotsOn >= 3 && !G.powerOn, use: () => this.powerUp()});
    // 화물 엘리베이터: 문 두 짝이 옆으로 열린다
    { const M = mats(); this.eDoors = [-1, 1].map(s => { const d = box(1.5, 2.3, .06, M.steel, 23.5 + s * .75, 1.15, 31.02); B.root.add(d); d.userData.s = s; return d; }); B.root.add(box(3.2, .3, .1, M.steel, 23.5, 2.45, 31)); const cl = new THREE.PointLight(0xffe8c0, 0, 4, 1.5); cl.position.set(23.5, 2.5, 31.5); B.root.add(cl); this.cabLight = cl;
      for (let x = 22; x <= 24; x++) B.g[31][x] = 'E';
      const panel = box(.12, .3, .03, M.dark, 24.75, 1.3, 31.3); panel.rotation.y = -Math.PI / 2; B.root.add(panel); const btn = box(.04, .04, .02, M.redGlow, 24.73, 1.34, 31.3); B.root.add(btn); this.eBtn = btn;
      G.addInter({lv: 'B1', p: V(24.7, 1.3, 31.3), r: 1.6, label: () => this.cab() ? '1층 버튼 누르기' : '모두 엘리베이터에 타야 한다', on: () => G.powerOn && this.eOpen > .9 && !this.riding, use: () => this.cab() ? this.ride() : S.deny()});
      G.addInter({lv: 'B1', p: V(23.5, 1.3, 30.8), r: 1.8, label: () => '엘리베이터', on: () => !G.powerOn, use: () => { S.deny(); G.say('움직이지 않는다. 전기가 필요하다.'); }}); }
    this.eOpen = 0;
    // 계단(내려가는 곳)·계단 문(지하, 열리지 않음)
    // ---- 괴물 준비 ----
    const C = G.C;
    // 환자는 휠체어에 앉아 있다
    { const wc = PROPS.wheelchair(mats()); C.patient.obj.add(wc.g); wc.g.scale.setScalar(1 / 1); C.patient.body.position.set(0, -.02, -.02); C.patient.play('Sitting_Idle_Loop', 0, 0.0001); C.patient.pose.calm = 1; C.patient.pose.noStut = 1; C.patient.lookLim = 1.6; }
    C.ceil.obj.rotation.z = Math.PI; C.ceil.play('Crouch_Fwd_Loop', 0, 1.4);
    C.long.play('Zombie_Idle_Loop', 0, 1);
    this.placePatient();
    this.hunt = {on: false, st: 'off', path: [], pathT: 0, last: V(), lostT: 0, stepD: 0, speed: 0, see: false, known: false};
    this.angel = {on: false};
    this.nurse = {on: false};
    this.sLight = new THREE.PointLight(0xffc8a0, 0, 3.5, 1.6); G.scene.add(this.sLight);
    this.evT = 30; this.fired = {}; this.ended = 0; this.going = 0; this.phoneT = 0; this.ringing = 0; this.sc2 = null;
  }

  // ---------- 문 ----------
  setupHides(lv) { const G = this.G; for (const h of G.LV[lv].hides) { const f = V(Math.sin(h.r), 0, Math.cos(h.r)), n = lv === 'CH' && h.x < 51 && h.z < 30 ? '고해실에 숨기' : lv === 'B1' || h.z > 40 ? '사물함에 숨기' : '옷장에 숨기'; G.addInter({lv, nt: 1, p: V(h.x + f.x * .3, 1.2, h.z + f.z * .3), r: 1.8, label: () => n, on: () => !this.co.mates().some(p => p.hidden === h), use: () => { G.hide(h); this.onHide(h); }}); } }
  setupDoors(lvs = ['F4', 'B1']) {
    const G = this.G;
    for (const lvn of lvs) for (const d of G.LV[lvn].doors) {
      G.addInter({lv: lvn, nt: 1, p: V(d.cx, 1.1, d.cz), r: 1.7, label: () => d.lock && !d.unlocked ? (d.lock === 'code' ? '잠긴 문 — 번호 자물쇠' : '잠긴 문') + (d.name ? ` (${d.name})` : '') : (d.want > .5 ? '문 닫기' : '문 열기') + (d.name ? ` · ${d.name}` : ''),
        use: async () => {
          if (d.lock && !d.unlocked) {
            if (this.chs[lvn]) return this.chs[lvn].lock(this, d);
            if (d.lock === 'code') { const ok = await G.keypad(this.code); if (ok) { d.unlocked = 1; G.flags.office = 1; this.lamp(d); this.openDoor(d); G.checkpoint('office'); G.objective('원장실을 뒤져라'); } return; }
            if (d.lock === 'key' && G.inv.key) { d.unlocked = 1; this.openDoor(d); return; }
            S.rattle(V(d.cx, 1, d.cz)); G.P.noise = 5;
            if (d.lock === 'key') { G.say('잠겨 있다. 열쇠가 필요하다.'); if (!G.flags.stairTried) { G.flags.stairTried = 1; if (!G.flags.knowChart) G.objective('계단 열쇠를 찾아라 — 간호사실을 뒤져라'); } }
            else G.say('문이 꿈쩍도 하지 않는다.');
            return;
          }
          if (d.want > .5) { d.want = 0; S.creak(V(d.cx, 1, d.cz), .7); } else this.openDoor(d);
          G.P.noise = Math.max(G.P.noise, 6);
        }});
    }
  }
  openDoor(d, slam) { const G = this.G; d.side = d.sideOf(G.P.pos); if (slam) d.side = -d.side; d.want = 1.75; d.slam = !!slam; slam ? S.slam(V(d.cx, 1, d.cz)) : S.creak(V(d.cx, 1, d.cz)); }

  lamp(d) { if (d.led) { d.led.material = d.led.material.clone(); d.led.material.color.set(0x10ff40); } }
  // ---------- 같이 하기 ----------
  setCode(c) { this.code = c; const it = this.items.find(i => i.key === 'chart'); it.m.children[0].material.map = paperTex(['환자 차트 — 403호', '', '이름: (지워짐)', '진단: (지워짐)', '', '투약 기록', '…', '', '원장 메모:', `  ${c}`]); }
  fuses() { return ['f_boiler', 'f_laundry', 'f_morgue'].filter(k => this.G.flags[k]).length; }
  cab() { const P = this.G.P, inn = p => p.pos.x > 21.9 && p.pos.x < 25.1 && p.pos.z > 30.7; return !this.co.on || (inn(P) && !P.down && !P.dead && [...this.co.pl.values()].every(p => p.away || (inn(p) && !p.dead))); }
  // 진행 깃발이 서면(내가 했든 친구가 했든) 벌어지는 일. quiet 는 늦게 들어왔을 때
  gotFlag(k, v = 1, quiet) {
    const G = this.G, it = this.items.find(i => i.key === k); if (it) { it.m.visible = false; if (!quiet) S.pickup(); }
    if (/^t_/.test(k)) { if (quiet) G.book.tag(k); else this.tagGot(k); return; }
    if (this.ch()) return this.after(k, v, quiet, 1);
    if (k === 'knowChart') { if (!quiet) { G.objective('403호에서 환자 차트를 찾아라'); if (!this.fired.phone) this.phoneT = 6; } }
    else if (k === 'chart') { G.flags.patient = 1; if (G.lvName === 'F4') G.C.patient.obj.visible = false; if (!quiet) G.objective(`원장실 문을 열어라 (번호 ${this.code})`, 8); }
    else if (k === 'office') { if (!quiet) { S.beep(1); G.objective('원장실을 뒤져라'); } }
    else if (k === 'key') { G.inv.key = 1; if (!quiet) this.chaseF4(); }
    else if (k === 'drawer') { this.drawerOpen = 1; this.items.find(i => i.key === 'f_morgue').m.visible = !G.flags.f_morgue; }
    else if (/^f_/.test(k)) { G.inv.fuse = this.fuses(); if (!quiet) { G.objective(G.inv.fuse >= 3 ? '발전기실로 가라' : `퓨즈 세 개를 찾아라 (${G.inv.fuse}/3)`); if (k === 'f_morgue') this.morgueRise(); } }
    else if (k === 'slots') { this.fillSlots(v); if (v >= 3 && !quiet) G.objective('레버를 내려라'); }
    else if (k === 'rise' && quiet) this.gurney();
    else if (k === 'power') { if (!quiet) this.powerUp(); else this.gotFlag2(k); }
  }
  gotFlag2() { const G = this.G; G.powerOn = 1; this.gen.userData.lever.rotation.x = 1.2; for (const f of G.LV.B1.fixtures) { f.base = .95; f.fl = .05; } this.eOpenWant = 1; }
  gurney() { const g = this.G.LV.B1.extra.gurney.find(g => Math.abs(g.position.x - 11) < .5); g.children.slice(-3).forEach(m => m.visible = false); }
  // 괴물이 노릴 사람을 고른다. 혼자면 언제나 나.
  target(o, keep) {
    if (!this.co.on) return this.G.P; const al = this.co.alive(); if (!al.length) return NOBODY; if (keep && al.includes(keep)) return keep;
    const eye = o.position.clone().setY(1.7), sc = p => Math.hypot(p.pos.x - o.position.x, p.pos.z - o.position.z) + (p.hidden ? 30 : 0) - (this.G.lv.los(eye, p.cam) ? 6 : 0);
    return al.map(p => [sc(p), p]).sort((a, b) => a[0] - b[0])[0][1];
  }
  can(P) { return P === this.G.P ? this.G.state === 'play' && !(this.G.grace > 0) : !P.dead && !P.busy; }
  hit(P, who) { this.co.hit(P, who); if (this.co.on) this.hold[who] = 2.5; }
  // 잡은 뒤에는 잠깐 멈췄다가 멀리서 다시 어슬렁거린다
  held(k, dt, back) { if (!(this.hold[k] > 0)) return false; this.hold[k] -= dt; if (this.hold[k] <= 0) back(); return true; }
  hideSeen(P, h) { const hu = this.hunt; if (hu.on && hu.st === 'chase' && hu.see && hu.tg === P && this.G.C.long.obj.position.distanceTo(P.pos) < 7) hu.sawHide = h; else if (hu.on && (!this.co.on || hu.tg === P)) { hu.st = hu.st === 'chase' ? 'search' : hu.st; hu.lostT = 0; } }
  // 방장 → 친구: 괴물의 자리와 동작
  mons() { return {long: this.hunt, nurse: this.nurse, patient: this.angel, surgeon: this.surg, mourner: this.mourn, crawler: this.crawl}; }
  snap() {
    const m = {}, q = v => Math.round(v * 100) / 100, me = this.mons();
    for (const k in me) if (me[k].on) { const c = this.G.C[k], o = c.obj; m[k] = {p: [q(o.position.x), q(o.position.z), q(o.rotation.y)], a: c.actName, s: q(c.act ? c.act.timeScale : 1), l: q(c.pose.lean || 0), w: q(c.lookW), st: me[k].cut ? 'cut' : me[k].st || ''}; }
    return m;
  }
  mirror(m) {
    const G = this.G, me = this.mons();
    for (const k in me) {
      const q = m[k]; if (!q && !this.remote[k] || (this.sc2 && k === 'long') || this.ended) continue; const c = G.needC(k);
      if (q) {
        if (this.scene && (this.scene.c === k || (k === 'long' && this.scene.k === 'glimpse') || (k === 'patient' && /behind/.test(this.scene.k)))) { this.clearPeek(); this.scene = null; }
        if (!this.remote[k]) { c.obj.position.set(q.p[0], 0, q.p[1]); c.obj.rotation.set(0, q.p[2], 0); c.pose.calm = k === 'patient' ? 1 : 0; if (k === 'patient') c.pose.headUp = .2; if (k === 'mourner') c.pose.kneel = q.st === 'weep' ? 1 : 0; }
        this.remote[k] = q; me[k].on = true; me[k].st = q.st;
      } else { this.remote[k] = null; me[k].on = false; me[k].st = 'off'; if (!(G.state === 'dying' && G.jumpWho === k)) c.obj.visible = false; }
    }
  }
  remoteUpdate(dt) {
    const G = this.G; for (const k in this.remote) {
      const q = this.remote[k]; if (!q || (G.state === 'dying' && G.jumpWho === k)) continue; const c = G.C[k], o = c.obj, f = Math.min(1, dt * 11);
      o.visible = true; const dx = q.p[0] - o.position.x, dz = q.p[1] - o.position.z; if (Math.hypot(dx, dz) > 4) o.position.set(q.p[0], 0, q.p[1]); else { o.position.x += dx * f; o.position.z += dz * f; } o.position.y = k === 'crawler' && this.wade(o.position.x, o.position.z) ? -.16 : 0;
      const dy = q.p[2] - o.rotation.y; o.rotation.y += Math.atan2(Math.sin(dy), Math.cos(dy)) * f; if (q.a) c.play(q.a, .25, q.s); c.pose.lean = q.l; c.lookW = q.w; this.poseOf(k, q.st, dt, c);
      let b = G.P.cam, bd = 1e9; for (const p of [G.P, ...this.co.mates()]) { const d = p.pos.distanceTo(o.position); if (d < bd && !p.dead) { bd = d; b = p.cam; } } c.look = b;
    }
  }
  // 내가 느끼는 긴장은 나와의 거리로 정한다
  coTension() {
    const G = this.G, P = G.P; if (P.down) return; const d = k => Math.hypot(G.C[k].obj.position.x - P.pos.x, G.C[k].obj.position.z - P.pos.z); let t = 0;
    if (this.hunt.on) t = Math.max(t, this.hunt.st === 'chase' ? Math.max(.3, Math.min(1, 1.6 - d('long') / 14)) : Math.max(0, 1 - d('long') / 14) * .6);
    if (this.nurse.on) t = Math.max(t, Math.max(0, 1 - d('nurse') / (this.nurse.st === 'charge' ? 14 : 8)) * (this.nurse.st === 'charge' ? .95 : .45));
    if (this.angel.on) t = Math.max(t, Math.max(0, 1 - d('patient') / 7) * .7);
    if (this.surg.on) t = Math.max(t, /chase|cut/.test(this.surg.st) ? Math.max(.4, 1.1 - d('surgeon') / 18) : Math.max(0, 1 - d('surgeon') / 12) * .5); if (this.mourn.on) t = Math.max(t, /rage|rise/.test(this.mourn.st) ? Math.max(.4, 1.2 - d('mourner') / 16) : Math.max(0, 1 - d('mourner') / 9) * .4); if (this.crawl.on) t = Math.max(t, /lunge|coil/.test(this.crawl.st) ? Math.max(.4, 1.2 - d('crawler') / 12) : Math.max(0, 1 - d('crawler') / 9) * .45); if (this.sc2) t = Math.max(t, .8); G.tension = t;
  }

  // ---------- 시작 ----------
  begin() {
    const G = this.G; G.inv.torch = 1; G.flags.torch = 1; G.P.hasTorch = G.P.torch = !G.run.dark; G.fade(1, .01); G.checkpoint('start');
    G.P.pitch = -.3; G.P.lockLook = 2.5;
    (async () => { await G.wait(1.2); G.fade(0, 4); await G.wait(1.5); G.say('…머리가 깨질 것 같다.', 3); await G.wait(3.5); G.say(G.run.dark ? '여기는… 병실인가. 손전등은 불이 들어오지 않는다.' : '여기는… 병실인가. 손에 손전등이 쥐어져 있다.', 3.5); await G.wait(3.5); G.say(G.run.dark ? '어둠에 눈이 조금씩 익는다.' : `${G.key('F')}${G.dev === 'pc' && /키$/.test(G.key('F')) ? '로' : '으로'} 손전등을 켜고 끈다.`, 3.5); G.objective('병동에서 빠져나갈 길을 찾아라'); })();
  }
  restore(name) {
    const G = this.G, F = G.flags; this.hideAll();
    G.dawn = 0; this.ended = 0; this.sLight.intensity = 0; G.inv.torch = 1; F.torch = 1; G.torchDim = 1; this.ringing = 0; G.blackout = 0; this.hunt.st = 'off'; this.riding = 0; this.going = 0; G.P.frozen = false; G.P.hasTorch = G.P.torch = !G.run.dark;
    if (F.drawer) this.drawerOpen = 1; if (F.slots) this.fillSlots(F.slots); if (F.power && !G.powerOn) this.gotFlag2('power');
    for (const it of this.items) it.m.visible = !F[it.key] && !(it.key === 'f_morgue' && !F.drawer) && (!it.vis || it.vis());
    const c = this.ch(); if (c) { c.sync(this); c.restore(this); return G.objective(c.objText(this), 7); }
    if (G.lvName === 'F4') {
      if (G.flags.office) { const d = G.LV.F4.doors.find(q => q.lock === 'code'); d.unlocked = 1; }
      if (G.flags.patient) this.startAngel(true); else this.placePatient();
      if (name === 'key' || G.inv.key) { this.chaseF4(true); }
      if (name === 'start') { G.objective('병동에서 빠져나갈 길을 찾아라'); }
    } else {
      this.startNurse(this.farCell(14));
      if (G.flags.rise) { const far = this.farCell(16); this.startHunt(far, G.flags.power ? 'chase' : 'patrol'); }
      if (G.flags.power) { G.objective('화물 엘리베이터로!'); }
      else G.objective(G.inv.fuse >= 3 ? '발전기실로 가라' : `퓨즈 세 개를 찾아라 (${G.inv.fuse || 0}/3)`);
    }
  }

  // ---------- 4층 사건 ----------
  patientBehind() {
    const G = this.G, P = G.P, c = G.C.patient; if (G.flags.patient) return; G.flags.patient = 1; this.clearPeek();
    // 쪽지를 내려놓는 사이 휠체어가 등 뒤에 와 있다
    const back = V(Math.sin(P.yaw), 0, Math.cos(P.yaw)); let d = 1.25; while (d > .7 && !G.free(P.pos.x + back.x * d, P.pos.z + back.z * d)) d -= .1;
    c.obj.position.set(P.pos.x + back.x * d, 0, P.pos.z + back.z * d); c.obj.rotation.y = Math.atan2(-back.x, -back.z); c.obj.visible = true; c.pose.headUp = 0; c.lookW = 0;
    this.origPatient?.(); G.silence = 3; S.squeak(c.obj.position.clone().setY(.5));
    this.scene = {k: 'behind', t: 0};
  }
  placePatient() { const c = this.G.C.patient; c.obj.position.set(21.4, 0, 1.9); c.obj.rotation.y = Math.PI; c.obj.visible = true; c.pose.headUp = 0; c.lookW = 0; }
  startAngel(restore, at) {
    const G = this.G, c = G.C.patient;
    if (this.guest) { if (!restore) { this.co.ev('angel', [c.obj.position.x, c.obj.position.z]); G.objective(`원장실 문을 열어라 (번호 ${this.code})`, 8); } else c.obj.visible = false; return; }
    if (at) c.obj.position.copy(at); this.angel = {on: true, path: [], pathT: 0, sq: 0, seenT: 0};
    if (restore) { const p = this.farCell(9, [[17, 1, 23, 9]]); c.obj.position.set(p.x, 0, p.z); }
    c.obj.visible = true; c.pose.headUp = .2; c.lookW = .7;
    G.objective(`원장실 문을 열어라 (번호 ${this.code})`, 8);
    G.checkpoint('chart');
  }
  // 지도에 찍을 목표 자리
  goals() {
    if (this.ch()) return this.ch().goals(this).map(([x, z]) => ({lv: this.G.lvName, x, z}));
    const G = this.G, F = G.flags, I = G.inv, out = [], at = (lv, x, z) => out.push({lv, x, z});
    const item = k => this.items.find(i => i.key === k);
    if (G.lvName === 'F4') {
      if (!F.torch) at('F4', 4.5, 1.5);
      else if (!F.knowChart && !F.chart) at('F4', 36.2, 8.1);
      else if (!F.chart) at('F4', 18.6, 3.6);
      else if (!F.office) at('F4', 29, 14);
      else if (!I.key) at('F4', 28.6, 19.8);
      else at('F4', 38.5, 19);
    } else {
      if (!F.n_b1) at('B1', 44.5, 5.6);
      else if (G.powerOn || F.power) at('B1', 23.5, 30);
      else if ((I.fuse || 0) < 3) { for (const k of ['f_boiler', 'f_laundry']) if (!F[k]) { const m = item(k).m.position; at('B1', m.x, m.z); } if (!F.f_morgue) { const p = this.drawer.getWorldPosition(V()); at('B1', p.x, p.z + .6); } }
      else { const gp = this.gen.position; at('B1', gp.x, gp.z + .8); }
    }
    return out;
  }
  chaseF4(restore) {
    const G = this.G; if (this.scene && this.scene.k === 'glimpse') this.scene = null; G.flags.chase = 1; this.angel.on = false; G.C.patient.obj.visible = false; this.clearPeek();
    if (!restore) G.checkpoint('key');
    (async () => {
      G.blackout = 1.2; G.blackoutFull = false; S.glass(V(29, 2.6, 16)); G.torchFlicker = 1.2; G.silence = 1.5;
      await G.wait(1.3); const c = G.C.long, near = this.co.on && [G.P, ...this.co.mates()].some(p => Math.hypot(p.pos.x - 14.5, p.pos.z - 12.5) < 7), sx = near ? 4 : 14.5; if (!this.guest) { c.obj.position.set(sx, 0, 12.5); c.obj.rotation.y = Math.PI / 2; c.obj.visible = true; }
      S.scream(V(14.5, 2, 12.5), 1.8); G.objective('계단으로 도망쳐라!', 6);
      const sd = G.LV.F4.doors.find(d => d.lock === 'key'); sd.unlocked = 1;
      this.startHunt(V(sx, 0, 12.5), 'chase', 3.25); this.chasing = true;
    })();
  }
  descend(remote) {
    const G = this.G; if (this.going || G.lvName !== 'F4') return; this.going = 1; if (!remote) this.co.ev('descend'); if (this.co.on) G.coopAwake(); G.P.frozen = true; S.step(1, 0, 0);
    (async () => { G.fade(1, .6); this.hunt.on = false; await G.wait(.8); this.hideAll(); S.slam(null); G.setLevel('B1'); G.placePlayer(G.spot(G.LV.B1.def.spawn), 0); G.P.yaw = Math.PI; G.tension = 0; this.chasing = false;
      await G.wait(1.2); G.P.frozen = false; G.fade(0, 2.5); this.going = 0; G.checkpoint('b1'); await G.wait(1.5); G.say('계단 문이 뒤에서 잠겼다… 저 위에서 무언가 문을 긁는다.', 4.5); S.knock(V(43, 3, 8), 4); this.startNurse(V(16.5, 0, 9)); await G.wait(5); G.objective('지하에서 나갈 길을 찾아라'); })();
  }

  // ---------- 지하 사건 ----------
  morgueRise() {
    const G = this.G; if (G.flags.rise) return; G.flags.rise = 1; G.silence = 3; this.clearPeek();
    (async () => {
      await G.wait(2.2); S.creak(V(11, 1, 4.5), .6); await G.wait(.8);
      // 들것의 시신이 일어난다
      this.gurney();
      const c = G.C.long; c.obj.position.set(11, .62, 4.5); c.obj.rotation.y = -.2 + Math.PI; c.obj.visible = true; c.play('LayToIdle', 0, .8); c.pose.calm = 1; c.lookW = 0; c.look = G.cam.position;
      S.growl(V(11, 1, 4.5), 2.4, .8); G.tension = .7;
      this.sc2 = {k: 'rise', t: 0};
    })();
  }
  ceilCrawl() {
    const G = this.G, c = G.C.ceil, P = G.P; if (this.fired.crawl) return; this.fired.crawl = 1; this.clearPeek();
    c.obj.visible = true; c.obj.position.set(23.5, 2.82, P.pos.z + 8); c.obj.rotation.set(0, 0, Math.PI); c.obj.rotation.y = 0; c.play('Crouch_Fwd_Loop', .1, 1.6);
    S.clicks(c.obj.position, 14); G.silence = 2;
    this.scene = {k: 'crawl', t: 0};
  }
  ceilDrop() {
    const G = this.G, c = G.C.ceil, P = G.P; this.fired.drop = 1; this.clearPeek();
    (async () => {
      G.silence = 2.5; await G.wait(1.4); S.clicks(V(P.pos.x, 2.7, P.pos.z), 10); await G.wait(1.1);
      const f = V(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); let d = 1.3; while (d > .7 && G.LV.B1.blocked(P.pos.x + f.x * d, P.pos.z + f.z * d)) d -= .1;
      c.obj.visible = true; c.obj.rotation.set(0, Math.atan2(-f.x, -f.z), 0); c.obj.position.set(P.pos.x + f.x * d, 2.2, P.pos.z + f.z * d); c.play('Crouch_Idle_Loop', 0, 1); c.pose.twist = 0; c.lookW = 1; c.look = G.cam.position;
      this.scene = {k: 'drop', t: 0, vy: 0};
      S.sting(1); S.scream(c.obj.position.clone().setY(1.2), 1.3); G.P.shake = .8; G.flash(.15);
    })();
  }
  fillSlots(n, quiet) { const s = this.gen.userData.slots; this.slotsOn = Math.min(3, n); s.forEach((m, i) => { if (i < this.slotsOn && !m.userData.f) { const f = this.mesh('fuse'); f.rotation.z = Math.PI / 2; f.position.copy(m.position).add(V(0, 0, .05)); this.gen.add(f); m.userData.f = f; } }); }
  powerUp() {
    const G = this.G; if (G.powerOn) return; G.powerOn = 1; G.flags.power = 1;
    const lev = this.gen.userData.lever; lev.rotation.x = 1.2; S.motor(true); S.thud(this.gen.position.clone().setY(1));
    (async () => {
      G.blackout = .6; await G.wait(1.4);
      for (const f of G.LV.B1.fixtures) { f.base = .95; f.fl = .05; }
      S.alarm(10); S.hum(14); G.objective('화물 엘리베이터로!', 8); G.checkpoint('power');
      this.eOpenWant = 1; S.ding();
      // 키다리가 소리를 듣고 달려온다
      const c = G.C.long; if (!this.hunt.on) { const p = this.farCell(18); this.startHunt(p, 'chase', 2.8); } else { this.hunt.st = 'chase'; this.hunt.known = true; this.hunt.speedMul = 2.8; }
      await G.wait(.8); S.scream(G.C.long.obj.position.clone().setY(2), 2);
    })();
  }
  ride(remote) {
    const G = this.G; if (this.riding) return; if (!remote) this.co.ev('ride'); if (this.co.on) G.coopAwake(); if (remote && !(G.P.pos.z > 30.6)) G.placePlayer(G.spot(V(23.5, 0, 31.4)), Math.PI); this.nurse.on = false; G.C.nurse.obj.visible = false; this.riding = 1; S.beep(1); this.eOpenWant = 0; S.motor(false); this.clearPeek();
    (async () => {
      const P = G.P; P.frozen = true;
      // 문이 닫히는 사이 키다리가 덮쳐온다
      const c = G.C.long; this.hunt.on = false; c.obj.visible = true; c.obj.position.set(23.5, 0, 26.5); c.obj.rotation.y = 0; c.play('Sprint_Loop', .1, 1.1); this.scene = {k: 'elev', t: 0};
      P.yaw = Math.PI; P.pitch = 0; await G.wait(2.2); S.slam(V(23.5, 1.4, 31)); P.shake = 1; G.flash(.1); c.obj.visible = false; this.scene = null;
      S.hum(10); await G.wait(2); G.blackout = 1.2; G.blackoutFull = true; S.clicks(V(23.5, 3.2, 31.5), 18); await G.wait(1.5); S.thud(V(23.5, 3.4, 31.5)); P.shake = .5;
      await G.wait(2.5); G.silence = 4; await G.wait(2); S.ding(); G.fade(1, 2.5); await G.wait(2.6); this.riding = 0; this.next('OR', true);
    })();
  }
  onHide(h) { if (!this.ch() && !this.G.night.on && !(this.hunt.on && this.hunt.st === 'chase') && (this.fired.lockN || 0) < 2 && (!this.fired.lockN || R() < .45)) this.lockPlan = {h, t: 0, at: 2.5 + R() * 2}; if (!this.guest) this.hideSeen(this.G.P, h); }

  // ---------- 길 찾기 ----------
  bfs(from, to) {
    const L = this.G.lv, W = L.GW, H = L.GH, fx = Math.floor(from.x), fz = Math.floor(from.z), tx = Math.floor(to.x), tz = Math.floor(to.z);
    if (!(fx >= 0 && fz >= 0 && tx >= 0 && tz >= 0 && fx < W && tx < W && fz < H && tz < H)) return null; const prev = new Int32Array(W * H).fill(-1), q = [fz * W + fx]; prev[q[0]] = q[0];
    for (let h = 0; h < q.length; h++) { const c = q[h]; if (c === tz * W + tx) break; const x = c % W, z = (c / W) | 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz, n = nz * W + nx; if (nx < 0 || nz < 0 || nx >= W || nz >= H || prev[n] >= 0) continue; if (!(L.passable(nx, nz, true) || (nx === tx && nz === tz))) continue; prev[n] = c; q.push(n); } }
    let c = tz * W + tx; if (prev[c] < 0) return null; const path = []; while (c !== prev[c]) { path.push(V(c % W + .5, 0, ((c / W) | 0) + .5)); c = prev[c]; } return path.reverse();
  }
  farCell(min, avoid = []) {
    const G = this.G, L = G.lv, P = G.P; for (let i = 0; i < 400; i++) { const x = 1 + Math.floor(R() * (L.GW - 2)), z = 1 + Math.floor(R() * (L.GH - 2)); if (!L.passable(x, z, true) || L.cell(x + .5, z + .5) !== '.') continue; const p = V(x + .5, 0, z + .5); if (p.distanceTo(P.pos) < min || (this.co.on && this.co.mates().some(q => q.pos.distanceTo(p) < min))) continue; if (avoid.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d)) continue; if (this.bfs(p, P.pos)) return p; } return V(L.def.spawn.x, 0, L.def.spawn.z);
  }
  seen(p, h = 1.2) { const c = this.G.cam; this.pm.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.frust.setFromProjectionMatrix(this.pm); const q = p.clone().setY(h); return this.frust.containsPoint(q) && this.G.lv.los(c.position, q); }

  // ---------- 키다리 ----------
  startHunt(p, st = 'patrol', mul) { if (this.guest) return; const h = this.hunt, c = this.G.C.long; Object.assign(h, {on: true, st, path: [], pathT: 0, lostT: 0, known: st === 'chase', speedMul: mul || 0, sawHide: null, idleT: 0}); c.obj.position.copy(p).setY(0); c.obj.visible = true; c.pose.calm = 0; c.lookW = 0; h.last.copy(this.G.P.pos); }
  huntUpdate(dt) {
    const G = this.G, h = this.hunt, c = G.C.long, o = c.obj, L = G.lv, S = this.X; if (!h.on) return;
    if (this.held('long', dt, () => this.startHunt(this.farCell(14), 'patrol'))) return;
    const P = h.tg = this.target(o, h.st === 'chase' || h.sawHide ? h.tg : null), pc = P.cam;
    const dist = Math.hypot(P.pos.x - o.position.x, P.pos.z - o.position.z), eye = o.position.clone().setY(2.1);
    // 보기: 정면 반원, 숨지 않았을 때. 손전등을 켜면 멀리서도 들킨다.
    const fw = V(Math.sin(o.rotation.y), 0, Math.cos(o.rotation.y)), to = V(P.pos.x - o.position.x, 0, P.pos.z - o.position.z).normalize();
    const D = G.D, range = (P.torch ? 11 : P.crouchK > .5 ? 3.5 : 7) * D.see;
    h.see = !P.hidden && dist < range && (fw.dot(to) > -.1 || dist < 2.5) && L.los(eye, pc);
    const heard = !P.hidden && P.noise > 0 && dist < P.noise * (L.los(eye, pc) ? 1.2 : .7);
    if (h.see || (h.st === 'chase' && h.known && dist < 3)) { if (h.st !== 'chase') { S.scream(eye, 1.3); if (P === G.P) P.shake = .3; } h.st = 'chase'; h.last.copy(P.pos); h.lostT = 0; }
    else if (heard && h.st !== 'chase') { h.st = 'hear'; h.last.copy(P.pos); h.pathT = 0; }
    if (h.st === 'chase' && !h.see) { h.lostT += dt; if (h.lostT > (G.powerOn ? 5 : 2.2)) { h.st = 'search'; h.searchT = 6; S.growl(eye, 1.5); } else if (G.powerOn && !P.hidden) h.last.copy(P.pos); }
    // 숨는 걸 봤다면 그 사물함으로
    let target = null, speed = 1.0;
    if (h.sawHide && P.hidden === h.sawHide) { target = V(h.sawHide.x + Math.sin(h.sawHide.r) * .8, 0, h.sawHide.z + Math.cos(h.sawHide.r) * .8); speed = 2.0; if (o.position.distanceTo(target) < .5) { h.sawHide.open = 1; this.hit(P, 'long'); return; } }
    else if (h.st === 'chase') { target = h.see ? P.pos : h.last; speed = h.speedMul || (G.powerOn ? 2.8 : 2.5); }
    else if (h.st === 'hear') { target = h.last; speed = 1.5; if (o.position.distanceTo(h.last) < .8) { h.st = 'search'; h.searchT = 4; } }
    else if (h.st === 'search') { h.searchT -= dt; speed = 0; if (h.searchT < 0) { h.st = 'patrol'; h.wp = null; } }
    if (h.st === 'patrol') { if (!h.wp || o.position.distanceTo(h.wp) < .8) { h.idleT = R() < .4 ? 2 + R() * 3 : 0; h.wp = this.farCell(0); for (let i = 0; i < 6 && h.wp.distanceTo(P.pos) > 22; i++) h.wp = this.farCell(0); } target = h.wp; speed = h.idleT > 0 ? 0 : 1.15; h.idleT -= dt; }
    if (P.hidden && !h.sawHide && h.st === 'chase') { h.st = 'search'; h.searchT = 5; }
    // 움직이기
    speed *= D.sp; if (G.grace > 0) speed = 0;
    if (target && speed > 0) {
      h.pathT -= dt; if (h.pathT < 0 || !h.path.length) { h.path = this.bfs(o.position, target) || []; h.path.shift(); h.pathT = h.st === 'chase' ? .3 : 1; }
      let goal = h.path[0] || target; if (h.st === 'chase' && h.see && dist < 4) goal = P.pos;
      const dx = goal.x - o.position.x, dz = goal.z - o.position.z, dl = Math.hypot(dx, dz);
      if (dl < .25 && h.path.length) h.path.shift();
      if (dl > .01) {
        // 닫힌 문은 부수듯 열어젖힌다
        const dcell = L.door(o.position.x + dx / dl * .7, o.position.z + dz / dl * .7); if (dcell && dcell.ang < .9 && !(dcell.lock && !dcell.unlocked)) { dcell.side = dcell.sideOf(o.position); dcell.want = 1.75; dcell.slam = true; S.slam(V(dcell.cx, 1, dcell.cz)); }
        const st = Math.min(dl, speed * dt); o.position.x += dx / dl * st; o.position.z += dz / dl * st;
        const yaw = Math.atan2(dx, dz); let dy = yaw - o.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); o.rotation.y += dy * Math.min(1, dt * (h.st === 'chase' ? 9 : 4));
        h.stepD += st; if (h.stepD > (speed > 2.5 ? 1.35 : 1.05)) { h.stepD = 0; S.monStep(o.position.clone().setY(.2), speed > 2.5 ? 1.2 : .8); if (R() < .2) S.drag(o.position.clone().setY(.4)); }
      }
    }
    c.play(speed > 2.5 ? 'Sprint_Loop' : speed > .1 ? 'Walk_Loop' : (R() < .002 ? 'Zombie_Scratch' : c.actName === 'Zombie_Scratch' ? 'Zombie_Scratch' : 'Zombie_Idle_Loop'), .3, speed > 2.5 ? .95 : speed > .1 ? .62 : 1);
    if (c.actName === 'Zombie_Scratch' && c.act.time > c.act.getClip().duration - .1) c.play('Zombie_Idle_Loop');
    c.pose.lean = speed > 2.5 ? .35 : 0; c.look = pc; c.lookW = h.st === 'chase' ? .8 : 0;
    // 숨소리·으르렁
    h.vT = (h.vT || 2) - dt; if (h.vT < 0) { h.vT = 3 + R() * 5; if (h.st === 'chase') S.growl(eye, 1.2); else if (R() < .6) S.breath(eye, 1.2); else S.clicks(eye, 5); }
    if (dist < .8 && !P.hidden && this.can(P)) this.hit(P, 'long');
    G.tension = Math.max(G.tension, h.st === 'chase' ? 1 : Math.max(0, 1 - dist / 14) * (h.st === 'hear' ? .8 : .55));
  }

  // ---------- 환자(보지 않을 때만 다가온다) ----------
  angelUpdate(dt) {
    const G = this.G, a = this.angel, c = G.C.patient, o = c.obj, S = this.X; if (!a.on) return;
    if (this.held('patient', dt, () => { const p = this.farCell(10, G.lvName === 'F4' ? [[17, 1, 23, 9]] : []); o.position.set(p.x, 0, p.z); o.visible = true; c.pose.headUp = .2; c.lookW = .7; c.play('Sitting_Idle_Loop', 0, .0001); a.path = []; })) return;
    const P = this.target(o); if (P === NOBODY) return; const eyes = this.co.on ? this.co.alive() : [P];
    const dist = Math.hypot(P.pos.x - o.position.x, P.pos.z - o.position.z), vis = eyes.some(p => p === G.P ? this.seen(o.position, .9) || this.seen(o.position, .3) : p.dir.dot(o.position.clone().setY(.9).sub(p.cam).normalize()) > .62 && G.lv.los(p.cam, o.position));
    c.look = P.cam;
    if (!vis && dist > 1) {
      a.pathT -= dt; if (a.pathT < 0 || !a.path.length) { a.path = this.bfs(o.position, P.pos) || []; a.path.shift(); a.pathT = .5; }
      const goal = a.path[0] || P.pos, dx = goal.x - o.position.x, dz = goal.z - o.position.z, dl = Math.hypot(dx, dz), sp = G.grace > 0 ? 0 : (dist > 12 ? 1.5 : .75) * G.D.sp;
      if (dl < .2 && a.path.length) a.path.shift();
      if (dl > .01) { const st = Math.min(dl, sp * dt); o.position.x += dx / dl * st; o.position.z += dz / dl * st; o.rotation.y = Math.atan2(dx, dz); a.sq -= st; if (a.sq < 0) { a.sq = 1.6 + R() * 2; S.squeak(o.position.clone().setY(.4)); } }
      a.moved = true;
    } else if (vis && a.moved) { a.moved = false; if (dist < 4) { G.silence = .4; S.creak(o.position.clone().setY(1), .4); } c.twT.setFromEuler(new THREE.Euler((R() - .5) * .6, (R() - .5) * .8, (R() - .5) * .8)); }
    if (dist < .8 && this.can(P)) this.hit(P, 'patient');
    G.tension = Math.max(G.tension, Math.max(0, 1 - dist / 7) * .7);
  }

  // ---------- 매 프레임 ----------
  update(dt, playing) {
    const G = this.G, P = G.P; G.tension = 0; const co = this.co.on, live = playing && !P.down && !P.dead;
    if (co ? G.state === 'end' : !playing) return;
    if (this.ended) return; const sc = this.scene, ch = this.ch();
    if (ch) ch.update(this, dt, live && !G.night.on && !this.going);
    else if (G.lvName === 'F4') {
      // 복도에 처음 나서면 먼 끝에 그것이 서 있다
      if (live && !this.hunt.on && !this.scene && !this.fired.glimpse && (P.hasTorch || G.run.dark) && P.pos.z > 10.6 && P.pos.z < 14) { this.fired.glimpse = 1; const c = G.C.long; c.obj.position.set(39.6, 0, 12.6); c.obj.rotation.y = -Math.PI / 2; c.obj.visible = true; c.play('Zombie_Idle_Loop', 0, .6); c.pose.calm = 1; this.scene = {k: 'glimpse', t: 0, seenT: 0}; G.LV.F4.fixtures.find(f => f.x === 39.5).base = .9; }
      if (sc?.k === 'glimpse') { sc.t += dt; const c = G.C.long; if (this.seen(c.obj.position, 1.6)) sc.seenT += dt; c.look = G.cam.position; c.lookW = Math.min(1, sc.seenT); if (sc.seenT > 1.8 || sc.t > 30 || P.pos.x > 31) { const f = G.LV.F4.fixtures.find(q => q.x === 39.5); f.dead = 1.2; f.base = .2; G.blackout = .25; S.drag(c.obj.position.clone().setY(.3)); setTimeout(() => { c.obj.visible = false; }, 120); this.scene = null; if (sc.seenT > 1.6) { G.tension = .6; S.whisper(V(P.pos.x - Math.sin(P.yaw) * -2, 1.6, P.pos.z - Math.cos(P.yaw) * -2), 2); } } }
      if (sc?.k === 'behind') { const c = G.C.patient; sc.t += dt; if (this.seen(c.obj.position, .9)) { c.pose.headUp = 1; c.lookW = 1; c.look = G.cam.position; S.sting(.9); S.squeak(c.obj.position.clone().setY(.5)); G.P.shake = .5; G.flash(.08); this.scene = {k: 'behind2', t: 0}; } }
      else if (sc?.k === 'behind2') { sc.t += dt; if (sc.t > 1.6) { this.scene = null; this.startAngel(); } }
      if (live && G.inv.key && P.pos.x > 35 && P.pos.z > 16.5) this.descend();
      if (this.chasing && G.inv.key) { const sd = G.LV.F4.doors.find(d => d.lock === 'key'); if (sd.want < .5 && Math.hypot(P.pos.x - sd.cx, P.pos.z - sd.cz) < 1.6) this.openDoor(sd); }
    } else {
      if (live && !this.fired.crawl && P.pos.x > 21.5 && P.pos.x < 25 && P.pos.z > 11 && P.pos.z < 17) this.ceilCrawl();
      if (sc?.k === 'crawl') { const c = G.C.ceil; sc.t += dt; const d = c.obj.position.z - P.pos.z; if (d > 3.2) c.obj.position.z -= dt * 2.6; else { c.setSpeed(.0001); c.look = G.cam.position; c.lookW = 1; sc.stop = (sc.stop || 0) + dt; if (sc.stop > .3 && !sc.cl) { sc.cl = 1; S.clicks(c.obj.position, 20); S.sting(.6); } } if ((sc.stop || 0) > 2.2 || sc.t > 7) { G.blackout = .4; G.blackoutFull = true; S.clicks(c.obj.position, 6); c.obj.visible = false; c.setSpeed(1.6); this.scene = null; } c.obj.rotation.y = Math.PI; }
      if (sc?.k === 'drop') { const c = G.C.ceil; sc.t += dt; sc.vy -= 12 * dt; c.obj.position.y = Math.max(0, c.obj.position.y + sc.vy * dt); if (sc.t > 1.7) { G.blackout = .5; G.blackoutFull = true; c.obj.visible = false; this.scene = null; c.pose.twist = 1; c.obj.rotation.set(0, 0, Math.PI); c.play('Crouch_Fwd_Loop', 0, 1.6); } }
      if (this.sc2?.k === 'rise') { const c = G.C.long, sc = this.sc2; sc.t += dt; c.look = G.cam.position; c.lookW = Math.min(1, sc.t / 2); if (sc.t > 2.6) { c.obj.position.y = Math.max(0, .62 - (sc.t - 2.6) * 1.5); } if (sc.t > 3.4) { this.sc2 = null; c.obj.position.y = 0; this.startHunt(c.obj.position.clone(), 'chase', 3.0); this.hunt.known = true; G.objective('도망쳐라 — 사물함에 숨을 수 있다', 6); G.checkpoint('rise'); } G.tension = .8; }
      if (sc?.k === 'elev') { const c = G.C.long; sc.t += dt; c.obj.position.z = Math.min(30.2, c.obj.position.z + dt * 4.2); c.look = G.cam.position; c.lookW = 1; }
      // 엘리베이터 문
      this.eOpen += ((this.eOpenWant || 0) - this.eOpen) * Math.min(1, dt * 1.2); if (this.eDoors) for (const d of this.eDoors) d.position.x = 23.5 + d.userData.s * (.75 + this.eOpen * 1.45);
      if (this.cabLight) this.cabLight.intensity = G.powerOn ? 3 : 0;
      const open = this.eOpen > .85; for (let x = 22; x <= 24; x++) G.LV.B1.g[31][x] = open ? '.' : 'E';
      if (this.drawerOpen && this.drawer) { this.drawer.position.z += (.9 - this.drawer.position.z) * Math.min(1, dt * 3); }
    }
    if (this.guest) this.remoteUpdate(dt); else { this.huntUpdate(dt); this.angelUpdate(dt); this.nurseUpdate(dt); this.surgeonUpdate(dt); this.mournUpdate(dt); this.crawlUpdate(dt); }
    if (co) this.coTension();
    if (live || !co) { if (!ch) this.scareUpdate(dt); this.randomEvents(dt); }
  }
  // ---------- 깜놀 장면 ----------
  free(k) {
    const G = this.G, c = G.C[k]; if (c.obj.visible || k === 'patient') return false;
    if (k === 'long' && (this.sc2 || this.hunt.on || (G.lvName === 'F4' && (G.flags.chase || G.inv.key)) || this.riding)) return false;
    if (k === 'nurse' && this.nurse.on) return false;
    return true;
  }
  pickFree() { for (const k of this.G.lvName === 'F4' ? ['nurse', 'long', 'ceil'] : ['long', 'ceil', 'nurse']) if (this.free(k)) return k; return null; }
  showAt(k, p, face, upside) {
    const c = this.G.C[k]; c.obj.visible = true; c.obj.position.copy(p); c.obj.rotation.set(0, face, upside ? Math.PI : 0);
    c.play(upside ? 'Crouch_Idle_Loop' : k === 'nurse' ? 'Idle_Loop' : 'Zombie_Idle_Loop', 0, .6); c.lookW = 1; c.look = this.G.cam.position; c.pose.calm = 0; c.pose.twist = 1;
    if (k === 'long') c.pose.lean = .55; return c;
  }
  clearPeek() { this.sLight.intensity = 0; const sc = this.scene; if (sc && sc.door) sc.door.open = 0; if (sc && sc.c) { const c = this.G.C[sc.c]; c.obj.visible = false; c.lookW = 0; c.pose.lean = 0; this.scene = null; } this.G.torchDim = 1; }
  endPeek(blk) { this.sLight.intensity = 0; const G = this.G, sc = this.scene; if (sc.door) { sc.door.open = 0; S.locker(V(sc.door.x, 1, sc.door.z), 1); S.slam(V(sc.door.x, 1, sc.door.z)); } const c = G.C[sc.c]; c.obj.visible = false; c.lookW = 0; c.pose.lean = 0; this.scene = null; G.torchDim = 1; if (blk) { G.blackout = .3; G.blackoutFull = true; } }
  // 등 뒤에 서 있다: 돌아보면
  lurk() {
    const G = this.G, P = G.P, k = this.pickFree(); if (!k) return false;
    const b = V(Math.sin(P.yaw), 0, Math.cos(P.yaw)); let d = 3.4; while (d > 1.6 && !G.free(P.pos.x + b.x * d, P.pos.z + b.z * d)) d -= .3; if (d <= 1.6) return false;
    const p = V(P.pos.x + b.x * d, 0, P.pos.z + b.z * d); if (!G.lv.los(G.cam.position, p.clone().setY(1.4)) || this.seen(p, 1.4)) return false;
    this.showAt(k, p, Math.atan2(-b.x, -b.z)); this.scene = {k: 'peek', c: k, t: 0, max: 10, h: 1.4, cue: 3}; S.breath(p.clone().setY(1.6), .9); return true;
  }
  // 손전등이 꺼졌다 켜지는 순간 눈앞에
  flickFace() {
    const G = this.G, P = G.P, k = this.pickFree(); if (!k || !P.torch || P.hidden) return false;
    const f = V(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); if (!G.free(P.pos.x + f.x * 1.25, P.pos.z + f.z * 1.25)) return false;
    this.scene = {k: 'flick', c: k, t: 0}; S.flick(); return true;
  }
  answerPhone() {
    const G = this.G, P = G.P; this.ringing = 0; this.fired.phone = 1; S.pickup(); this.co.ev('phone');
    (async () => {
      G.say('…여보세요?', 2.5); await G.wait(1.5); S.breath(G.cam.position.clone(), 1); G.say('수화기 너머로 숨소리만 들린다.', 3); await G.wait(2.5);
      S.whisper(G.cam.position.clone(), 2); G.say('"…뒤에."', 2.5); G.silence = 3; await G.wait(1.2);
      if (G.state !== 'play' || G.lvName !== 'F4') return; if (this.scene && (this.scene.k === 'peek' || this.scene.k === 'flick')) this.clearPeek(); if (this.scene) return;
      const k = this.pickFree(); if (!k) return; const b = V(Math.sin(P.yaw), 0, Math.cos(P.yaw)); let d = 1.5; while (d > .8 && !G.free(P.pos.x + b.x * d, P.pos.z + b.z * d)) d -= .1;
      const p = V(P.pos.x + b.x * d, 0, P.pos.z + b.z * d); this.showAt(k, p, Math.atan2(-b.x, -b.z)); this.scene = {k: 'peek', c: k, t: 0, max: 8, h: 1.4, cue: 2.5, lunge: 1};
    })();
  }
  // 화장실: 천장에 거꾸로 매달린 여자
  bathroom() {
    const G = this.G, P = G.P; if (this.scene && (this.scene.k === 'peek' || this.scene.k === 'flick')) this.clearPeek(); if (this.scene) return; this.fired.bath = 1; if (!this.free('ceil')) return;
    const f = V(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); let d = 2.4; while (d > 1.2 && !G.free(P.pos.x + f.x * d, P.pos.z + f.z * d)) d -= .2;
    const p = V(P.pos.x + f.x * d, 2.82, P.pos.z + f.z * d); const c = this.showAt('ceil', p, Math.atan2(-f.x, -f.z), true); c.play('Crouch_Fwd_Loop', 0, .0001);
    G.torchFlicker = .8; S.clicks(p, 12); G.silence = 2.5; this.scene = {k: 'peek', c: 'ceil', t: 0, max: 6, h: 2.2, cue: 2, lunge: 1, drop: 1};
  }
  scareUpdate(dt) {
    const G = this.G, P = G.P, sc = this.scene;
    // 전화벨
    if (this.phoneT > 0) { this.phoneT -= dt; if (this.phoneT <= 0 && G.lvName === 'F4') { this.ringing = 1; this.ringN = 0; this.ringT = 0; } }
    if (this.ringing) { this.ringT -= dt; if (this.ringT < 0) { this.ringT = 2.6; S.ring(V(38.4, .9, 8)); if (++this.ringN > 9 || G.lvName !== 'F4') this.ringing = 0; else if (this.ringN === 1) G.say('어디선가 전화벨이 울린다.', 3); } }
    // 화장실
    if (G.lvName === 'F4' && !this.fired.bath && P.pos.x > 17.3 && P.pos.x < 22.7 && P.pos.z > 15.6 && P.pos.z < 19.5) this.bathroom();
    // 사물함 안: 문을 두드리고 들여다본다
    const lp = this.lockPlan;
    if (lp) { if (P.hidden !== lp.h) this.lockPlan = null; else if (!this.scene) { lp.t += dt;
      if (lp.t > lp.at && !lp.kn) { lp.kn = 1; S.knock(V(lp.h.x, 1.3, lp.h.z), 3); G.silence = 2; }
      if (lp.t > lp.at + 1.5) { this.lockPlan = null; const k = this.pickFree(); if (k) { this.fired.lockN = (this.fired.lockN || 0) + 1; const h = lp.h, f = V(Math.sin(h.r), 0, Math.cos(h.r)); this.showAt(k, V(h.x + f.x * .62, 0, h.z + f.z * .62), Math.atan2(-f.x, -f.z)); this.scene = {k: 'peek', c: k, t: 0, max: 3, force: 1, hold: 1.8, lamp: 1, door: h}; h.open = .38; S.creak(V(h.x, 1.2, h.z), 1.3); P.yaw = h.r + Math.PI; P.pitch = k === 'long' ? .25 : .05; P.lockLook = 1.2; this.sLight.position.set(h.x + f.x * .3, 1.75, h.z + f.z * .3); } } } }
    if (sc?.k === 'peek') {
      const c = G.C[sc.c], o = c.obj; sc.t += dt; c.look = G.cam.position; c.lookW = 1;
      if (!sc.hit && (sc.force || this.seen(o.position, sc.h || 1.5))) { sc.hit = 1; sc.hitT = sc.t; S.sting(1); S.scream(o.position.clone().setY(1.5), .9); P.shake = .7; G.flash(.12); c.twT.setFromEuler(new THREE.Euler(.3, .6, .5)); if (sc.drop) c.play('Crouch_Idle_Loop', 0, 1.5); }
      if (sc.lamp) this.sLight.intensity = Math.random() < .12 ? .3 : 2.2;
      if (!sc.hit && sc.cue && sc.t > sc.cue && !sc.cued) { sc.cued = 1; S.whisper(o.position.clone().setY(1.6), 1.4); }
      if (sc.hit && sc.lunge) { const dx = P.pos.x - o.position.x, dz = P.pos.z - o.position.z, dl = Math.hypot(dx, dz); if (dl > .55) { o.position.x += dx / dl * dt * 5; o.position.z += dz / dl * dt * 5; } if (sc.drop) o.position.y = Math.max(1.9, o.position.y - dt * 3); }
      if ((sc.hit && sc.t - sc.hitT > (sc.hold || .6)) || (!sc.hit && sc.t > sc.max)) this.endPeek(sc.hit);
    }
    if (sc?.k === 'flick') {
      sc.t += dt; const c = G.C[sc.c];
      if (sc.t < .55) G.torchDim = 0;
      else if (sc.t < .9) { if (!sc.on) { sc.on = 1; const f = V(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); this.showAt(sc.c, V(P.pos.x + f.x * 1.25, 0, P.pos.z + f.z * 1.25), Math.atan2(-f.x, -f.z)); S.sting(1); S.scream(c.obj.position.clone().setY(1.5), .7); P.shake = .6; } G.torchDim = Math.random() < .2 ? .15 : 1; }
      else if (sc.t < 1.4) { G.torchDim = 0; c.obj.visible = false; }
      else { c.lookW = 0; c.pose.lean = 0; G.torchDim = 1; this.scene = null; S.flick(); }
    }
  }

  // ---------- 지하 간호사: 빛을 비추면 달려든다 ----------
  startNurse(p) { if (this.guest) return;
    const n = this.nurse, c = this.G.C.nurse; Object.assign(n, {on: true, st: 'wander', path: [], pathT: 0, goal: null, litT: 0, chT: 0, stunT: 0, idleT: 1 + R() * 2, snd: 3, dark: 0});
    c.obj.position.copy(p).setY(0); c.obj.rotation.set(0, R() * 6, 0); c.obj.visible = true; c.play('Idle_Loop', 0, .7); c.lookW = 0; c.pose.lean = 0;
  }
  nurseUpdate(dt) {
    const G = this.G, n = this.nurse, c = G.C.nurse, o = c.obj, L = G.lv, S = this.X; if (!n.on) return;
    if (this.held('nurse', dt, () => this.startNurse(this.farCell(14)))) return;
    // 불을 비추고 있는 사람이 있으면 그 사람부터
    const shine = p => { const w = V(o.position.x - p.cam.x, 1.3 - p.cam.y, o.position.z - p.cam.z), l = w.length(); return p.torch && !p.hidden && l < 10 && (p === G.P ? G.cam.getWorldDirection(V()) : p.dir).dot(w.divideScalar(l)) > .93 && L.los(p.cam, o.position.clone().setY(1.3)); };
    const P = n.tg = n.st === 'charge' ? this.target(o, n.tg) : (this.co.on && this.co.alive().find(shine)) || this.target(o);
    const dist = Math.hypot(P.pos.x - o.position.x, P.pos.z - o.position.z), cp = P.cam, lit = shine(P);
    n.litT = lit ? n.litT + dt : Math.max(0, n.litT - dt * .5);
    if (n.st !== 'charge' && !(G.grace > 0) && (n.litT > .7 || (dist < 1.5 && !P.hidden))) {
      n.st = 'charge'; n.chT = 0; n.dark = 0; n.path = []; S.sting(.8); S.scream(o.position.clone().setY(1.6), 1.2); c.play('Sprint_Loop', .15, 1.15);
      if (P === G.P ? !G.flags.nurseHint : !P.nh) { if (P === G.P) { G.flags.nurseHint = 1; G.say(`불을 꺼라! (${G.key('F')})`, 3); } else { P.nh = 1; this.co.ev('say', [P.id, '불을 꺼라!', 3]); } }
    }
    let goal = null, sp = 0;
    if (n.st === 'charge') {
      n.chT += dt; goal = P.pos; sp = G.grace > 0 ? 0 : 3.1 * G.D.sp; c.look = cp; c.lookW = 1;
      n.dark = (!P.torch || P.hidden) ? n.dark + dt : 0;
      if (n.dark > .5 || n.chT > 7) { n.st = 'stun'; n.stunT = 3; n.litT = 0; c.play('Idle_Loop', .3, .6); S.whisper(o.position.clone().setY(1.6), 1.5); }
      if (dist < .8 && this.can(P)) this.hit(P, 'nurse');
    } else if (n.st === 'stun') { n.stunT -= dt; c.lookW = .6; c.look = cp; if (n.stunT < 0) { n.st = 'wander'; n.goal = null; } }
    else {
      c.lookW = 0;
      if (!n.goal) { n.idleT -= dt; if (n.idleT < 0) { for (let i = 0; i < 60; i++) { const x = Math.floor(o.position.x + (R() - .5) * 24), z = Math.floor(o.position.z + (R() - .5) * 24); if (x < 1 || z < 1 || x >= L.GW - 1 || z >= L.GH - 1 || !L.passable(x, z, true) || L.cell(x + .5, z + .5) !== '.') continue; const g = V(x + .5, 0, z + .5); if (Math.hypot(g.x - P.pos.x, g.z - P.pos.z) < 4) continue; const pth = this.bfs(o.position, g); if (pth && pth.length > 3) { n.goal = g; n.path = pth; n.path.shift(); c.play('Zombie_Walk_Fwd_Loop', .4, .75); break; } } } }
      else { goal = n.path[0] || n.goal; sp = .75; if (Math.hypot(n.goal.x - o.position.x, n.goal.z - o.position.z) < .5) { n.goal = null; n.idleT = 2 + R() * 4; c.play('Idle_Loop', .4, .6); } }
    }
    if (goal && sp > 0) {
      if (n.st === 'charge') { n.pathT -= dt; if (n.pathT < 0 || !n.path.length) { n.path = this.bfs(o.position, P.pos) || []; n.path.shift(); n.pathT = .4; } goal = n.path[0] || P.pos; }
      const dx = goal.x - o.position.x, dz = goal.z - o.position.z, dl = Math.hypot(dx, dz);
      if (dl < .2 && n.path.length) n.path.shift();
      if (dl > .01) { const st = Math.min(dl, sp * dt); o.position.x += dx / dl * st; o.position.z += dz / dl * st; const want = Math.atan2(dx, dz); let dy = want - o.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); o.rotation.y += dy * Math.min(1, dt * 8); }
    }
    n.snd -= dt; if (n.snd < 0) { n.snd = 4 + R() * 5; if (dist < 16) S.whisper(o.position.clone().setY(1.6), 1.2); }
    G.tension = Math.max(G.tension, n.st === 'charge' ? .95 : Math.max(0, 1 - dist / 8) * .45);
  }

  // 무작위 공포: 노크, 먼 문 쾅, 등 뒤 속삭임, 전등 터짐, 위층 발소리
  randomEvents(dt) {
    const G = this.G, P = G.P; this.evT -= dt; if (this.evT > 0 || this.scene) return; this.evT = 22 + R() * 28;
    const L = G.lv, back = V(Math.sin(P.yaw), 0, Math.cos(P.yaw)), pick = R();
    if (!this.ch() && !G.night.on && !P.hidden && !(this.hunt.on && this.hunt.st === 'chase') && this.nurse.st !== 'charge' && R() < .45) { if (R() < .5 ? this.lurk() || this.flickFace() : this.flickFace() || this.lurk()) { this.evT = 25 + R() * 25; return; } }
    if (pick < .2) { const ds = L.doors.filter(d => d.want < .5 && !d.lock && Math.hypot(d.cx - P.pos.x, d.cz - P.pos.z) < 12); const d = ds[Math.floor(R() * ds.length)]; if (d) S.knock(V(d.cx, 1.2, d.cz), 3 + Math.floor(R() * 3)); }
    else if (pick < .38) { const ds = L.doors.filter(d => d.want > .5 && !d.lock && Math.hypot(d.cx - P.pos.x, d.cz - P.pos.z) > 7); const d = ds[Math.floor(R() * ds.length)]; if (d) { d.want = 0; d.slam = true; S.slam(V(d.cx, 1, d.cz)); } }
    else if (pick < .58 && L.def.out?.(Math.floor(P.pos.x), Math.floor(P.pos.z))) S.wind();
    else if (pick < .58) S.whisper(V(P.pos.x + back.x * 1.5, 1.7, P.pos.z + back.z * 1.5), 2.5);
    else if (pick < .72) { const fx = L.fixtures.filter(f => f.base > .1 && f.d2 < 100 && f.tube); const f = fx[Math.floor(R() * fx.length)]; if (f) { f.base = 0; S.glass(V(f.x, 2.6, f.z)); G.flash(.06); } else { G.torchFlicker = 1.5; S.flick(); } }
    else if (pick < .86) { if (G.lvName === 'F4') { for (let i = 0; i < 4; i++) setTimeout(() => S.thud(V(P.pos.x + 3 - i * 1.5, 4.5, P.pos.z + 2)), i * 700); } else if (!this.hunt.on || this.hunt.st === 'patrol') S.drag(V(P.pos.x + back.x * 6, .4, P.pos.z + back.z * 6)); }
    else { G.torchFlicker = 1.2; S.flick(); setTimeout(() => S.breath(V(P.pos.x + back.x * 1.2, 1.7, P.pos.z + back.z * 1.2), .8), 400); }
  }
}
const NOBODY = {pos: V(999, 0, 999), cam: V(999, 1.6, 999), hidden: {x: 999, z: 999, r: 0}, noise: 0, torch: false, crouchK: 0, dir: V(0, 0, 1), dead: true, busy: true};
Object.assign(Story.prototype, BEASTS);
