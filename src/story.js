// 이야기와 괴물: 목표, 물건, 문, 깜짝 장면, 키다리의 사냥, 환자의 다가옴, 천장의 여자
import * as THREE from 'three';
import {PROPS, mats, box, paperTex} from './level.js';
import {S} from './audio.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const R = Math.random;
const NOTES = {
  rules: '환자 여러분께\n\n정전이 되면 병실 밖으로 나오지 마십시오.\n복도에서 긁는 소리가 들리면\n불을 끄고, 숨을 죽이십시오.\n\n그것은 빛과 소리를 따라옵니다.\n\n— 4층 간호사실',
  nurse: '간호 일지 (마지막 장)\n\n원장님이 또 지하에 내려갔다.\n계단 열쇠는 원장실 책상에 있다.\n원장실 비밀번호는 원장님이 날마다\n들여다보던 그 환자의 차트에 적혀 있다.\n\n403호.\n그 환자는 휠체어에서 일어나지 않는다.\n그런데 아침마다 자리가 바뀌어 있다.',
  b1: '지하 1층 — 정전 시 조치\n\n1. 발전기실 패널에 예비 퓨즈 3개를 끼운다.\n2. 레버를 내린다.\n3. 화물 엘리베이터가 다시 움직인다.\n\n예비 퓨즈 보관: 보일러실 · 세탁실 · 영안실\n\n※ 영안실 3번 서랍은 열지 말 것.',
  diary: '…실험체는 키가 계속 자란다.\n이제 2미터 반. 얼굴이 갈라졌다.\n눈은 덮였는데, 우리가 어디 있는지 안다.\n소리를 듣는다. 숨소리까지.\n\n오늘 밤 영안실 서랍에 넣었다.\n죽은 줄 알았다.\n\n— 원장',
};

export class Story {
  constructor(G) { this.G = G; this.items = []; this.frust = new THREE.Frustum(); this.pm = new THREE.Matrix4(); }

  // ---------- 물건 모형 ----------
  mesh(kind) {
    const M = mats(), g = new THREE.Group();
    if (kind === 'torch') { const b = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, .24, 12), M.steel); b.rotation.z = Math.PI / 2; const h = new THREE.Mesh(new THREE.CylinderGeometry(.04, .03, .05, 12), M.steel); h.rotation.z = Math.PI / 2; h.position.x = .14; g.add(b, h); }
    else if (kind === 'note' || kind === 'chart') { const t = paperTex(kind === 'chart' ? ['환자 차트 — 403호', '', '이름: (지워짐)', '진단: (지워짐)', '', '투약 기록', '…', '', '원장 메모:', `  ${this.code}`] : ['…', '', '……', '', '…']); const p = new THREE.Mesh(new THREE.PlaneGeometry(.21, .28), new THREE.MeshStandardMaterial({map: t, roughness: .9, side: THREE.DoubleSide})); p.rotation.x = -Math.PI / 2; p.position.y = .004; g.add(p); if (kind === 'chart') { const cb = box(.24, .01, .32, M.wood, 0, 0, 0); g.add(cb); p.position.y = .007; } }
    else if (kind === 'key') { const r = new THREE.Mesh(new THREE.TorusGeometry(.018, .005, 6, 14), M.metal); r.rotation.x = Math.PI / 2; const s = box(.07, .006, .012, M.metal, .045, 0, 0); g.add(r, s); const tag = box(.05, .003, .03, new THREE.MeshStandardMaterial({color: 0x992211}), -.04, 0, 0); g.add(tag); }
    else if (kind === 'fuse') { const b = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .1, 10), new THREE.MeshStandardMaterial({color: 0xc8b070, roughness: .3, metalness: .2, emissive: 0x442200, emissiveIntensity: .4})); b.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .02, 10), M.steel); c.rotation.z = Math.PI / 2; c.position.x = s * .055; g.add(c); } g.add(b); }
    g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return g;
  }
  item(lv, key, kind, p, label, onTake) {
    const G = this.G, m = this.mesh(kind); m.position.copy(p); m.rotation.y = R() * 3; G.LV[lv].root.add(m);
    const it = {key, m, lv}; it.inter = G.addInter({lv, p: p.clone().add(V(0, .05, 0)), r: 2.1, label: () => label, on: () => !G.flags[key], use: () => { G.flags[key] = 1; m.visible = false; S.pickup(); G.P.noise = Math.max(G.P.noise, 4); onTake && onTake(); }});
    this.items.push(it); return it;
  }

  init() {
    const G = this.G, F = G.LV.F4, B = G.LV.B1;
    this.code = String(1000 + Math.floor(R() * 9000));
    this.setupDoors();
    // ---- 4층 ----
    this.item('F4', 'torch', 'torch', V(4.5, .83, 1.5), '손전등 줍기', () => { G.P.hasTorch = true; G.P.torch = true; S.flick(); G.inv.torch = 1; G.say('F 로 손전등을 켜고 끈다.', 4); G.objective('병동에서 빠져나갈 길을 찾아라'); });
    this.item('F4', 'n_rules', 'note', V(3.2, .01, 8.6), '쪽지 읽기', () => G.note(NOTES.rules));
    this.item('F4', 'n_nurse', 'note', V(36.2, .8, 8.1), '간호 일지 읽기', () => G.note(NOTES.nurse).then(() => { G.flags.knowChart = 1; G.objective('403호에서 환자 차트를 찾아라'); }));
    this.item('F4', 'chart', 'chart', V(18.6, .75, 3.6), '환자 차트 보기', () => G.note(NOTES.nurse.slice(0, 0) + `환자 차트 — 403호\n\n이름: (긁혀서 지워짐)\n입원: 23년째\n\n원장 메모:\n"눈을 마주치지 말 것.\n 보고 있을 때는 움직이지 않는다."\n\n원장실 ${this.code}`).then(() => this.patientBehind()));
    this.item('F4', 'key', 'key', V(28.6, .8, 19.8), '열쇠 줍기', () => { G.inv.key = 1; this.chaseF4(); });
    G.addInter({lv: 'F4', p: V(1.05, 1.3, 12.5), r: 2, label: () => '엘리베이터 버튼', use: () => { S.deny(); G.say('불이 들어오지 않는다. 전기가 끊겼다.'); }});
    // 멈춘 엘리베이터 문(장식)
    { const M = mats(); for (const s of [-1, 1]) F.root.add(box(.04, 2.2, .7, M.steel, 1.02, 1.1, 12.5 + s * .36)); F.root.add(box(.06, .12, .08, M.dark, 1.03, 1.3, 13.3)); }
    // ---- 지하 ----
    this.item('B1', 'n_b1', 'note', V(44.5, .01, 5.6), '쪽지 읽기', () => G.note(NOTES.b1).then(() => G.objective(`퓨즈 세 개를 찾아라 (${G.inv.fuse || 0}/3)`)));
    this.item('B1', 'n_diary', 'note', V(40.3, .8, 27.8), '원장 일기 읽기', () => G.note(NOTES.diary));
    const fuse = () => { G.inv.fuse = (G.inv.fuse || 0) + 1; G.objective(G.inv.fuse >= 3 ? '발전기실로 가라' : `퓨즈 세 개를 찾아라 (${G.inv.fuse}/3)`); G.checkpoint('fuse'); };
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
      G.addInter({lv: 'B1', p: wp.clone().add(V(0, 0, .1)), r: 2, label: () => '3번 서랍 열기', on: () => !G.flags.drawer, use: () => { G.flags.drawer = 1; S.creak(wp, 1.4); this.drawerOpen = 1; this.items.find(i => i.key === 'f_morgue').m.visible = true; }});
      for (const o of drw) if (o !== d) { const p = o.getWorldPosition(V()); G.addInter({lv: 'B1', p: p.add(V(0, 0, .1)), r: 1.6, label: () => '서랍', use: () => { S.rattle(p); G.say('녹이 슬어 열리지 않는다.', 2); }}); } }
    // 사물함: 숨기
    for (const h of B.hides) { const f = V(Math.sin(h.r), 0, Math.cos(h.r)); G.addInter({lv: 'B1', p: V(h.x + f.x * .3, 1.2, h.z + f.z * .3), r: 1.8, label: () => '사물함에 숨기', use: () => { G.hide(h); this.onHide(h); }}); }
    // 발전기
    const gen = B.extra.generator[0], gp = gen.position;
    this.gen = gen; this.slotsOn = 0;
    G.addInter({lv: 'B1', p: V(gp.x - .7, 1.0, gp.z + .8), r: 2.2, label: () => (G.inv.fuse || 0) > this.slotsOn ? '퓨즈 끼우기' : this.slotsOn >= 3 ? '퓨즈가 모두 끼워졌다' : `빈 퓨즈 자리 (${this.slotsOn}/3)`, use: () => { if ((G.inv.fuse || 0) > this.slotsOn) { this.fillSlots(G.inv.fuse); S.beep(1); G.P.noise = 6; if (this.slotsOn >= 3) G.objective('레버를 내려라'); } else S.deny(); }});
    G.addInter({lv: 'B1', p: V(gp.x + .4, 1.2, gp.z + .8), r: 2.2, label: () => '레버 내리기', on: () => this.slotsOn >= 3 && !G.powerOn, use: () => this.powerUp()});
    // 화물 엘리베이터: 문 두 짝이 옆으로 열린다
    { const M = mats(); this.eDoors = [-1, 1].map(s => { const d = box(1.5, 2.3, .06, M.steel, 23.5 + s * .75, 1.15, 31.02); B.root.add(d); d.userData.s = s; return d; }); B.root.add(box(3.2, .3, .1, M.steel, 23.5, 2.45, 31)); const cl = new THREE.PointLight(0xffe8c0, 0, 4, 1.5); cl.position.set(23.5, 2.5, 31.5); B.root.add(cl); this.cabLight = cl;
      for (let x = 22; x <= 24; x++) B.g[31][x] = 'E';
      const panel = box(.12, .3, .03, M.dark, 24.75, 1.3, 31.3); panel.rotation.y = -Math.PI / 2; B.root.add(panel); const btn = box(.04, .04, .02, M.redGlow, 24.73, 1.34, 31.3); B.root.add(btn); this.eBtn = btn;
      G.addInter({lv: 'B1', p: V(24.7, 1.3, 31.3), r: 1.6, label: () => '1층 버튼 누르기', on: () => G.powerOn && this.eOpen > .9 && !this.riding, use: () => this.ride()});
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
    this.evT = 30; this.fired = {};
  }

  // ---------- 문 ----------
  setupDoors() {
    const G = this.G;
    for (const lvn of ['F4', 'B1']) for (const d of G.LV[lvn].doors) {
      G.addInter({lv: lvn, p: V(d.cx, 1.1, d.cz), r: 1.7, label: () => d.lock && !d.unlocked ? (d.lock === 'code' ? '잠긴 문 — 번호 자물쇠' : '잠긴 문') + (d.name ? ` (${d.name})` : '') : (d.want > .5 ? '문 닫기' : '문 열기') + (d.name ? ` · ${d.name}` : ''),
        use: async () => {
          if (d.lock && !d.unlocked) {
            if (d.lock === 'code') { const ok = await G.keypad(this.code); if (ok) { d.unlocked = 1; G.flags.office = 1; d.led.material = d.led.material.clone(); d.led.material.color.set(0x10ff40); this.openDoor(d); G.checkpoint('office'); G.objective('원장실을 뒤져라'); } return; }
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
  openDoor(d, slam) { const G = this.G; d.side = (G.P.pos.z < d.cz ? 1 : -1) * (slam ? -1 : 1) * (G.P.pos.z < d.cz ? 1 : 1); d.side = G.P.pos.z < d.cz ? -1 : 1; if (slam) d.side = -d.side; d.want = 1.75; d.slam = !!slam; slam ? S.slam(V(d.cx, 1, d.cz)) : S.creak(V(d.cx, 1, d.cz)); }

  // ---------- 시작 ----------
  begin() {
    const G = this.G; G.fade(1, .01); G.checkpoint('start');
    G.P.pitch = -.3; G.P.lockLook = 2.5;
    (async () => { await G.wait(1.2); G.fade(0, 4); await G.wait(1.5); G.say('…머리가 깨질 것 같다.', 3); await G.wait(3.5); G.say('여기는… 병실인가. 너무 어둡다.', 3.5); await G.wait(3); if (!G.inv.torch) G.objective('손전등을 찾아라'); })();
  }
  restore(name) {
    const G = this.G, C = G.C;
    for (const k in C) C[k].obj.visible = false;
    for (const it of this.items) it.m.visible = !G.flags[it.key] && !(it.key === 'f_morgue' && !G.flags.drawer);
    this.hunt.on = false; this.hunt.st = 'off'; this.angel.on = false; this.scene = null; G.tension = 0; G.blackout = 0; this.chasing = false;
    G.P.hasTorch = !!G.inv.torch; G.P.torch = G.P.hasTorch;
    this.riding = 0; this.going = 0; G.P.frozen = false;
    if (G.lvName === 'F4') {
      if (G.flags.office) { const d = G.LV.F4.doors.find(q => q.lock === 'code'); d.unlocked = 1; }
      if (G.flags.patient) this.startAngel(true); else this.placePatient();
      if (name === 'key' || G.inv.key) { this.chaseF4(true); }
      if (name === 'start') { G.objective('손전등을 찾아라'); }
    } else {
      // 지하: 엘리베이터·발전기 상태
      this.fillSlots(this.slotsOn, true);
      if (G.flags.rise) { const far = this.farCell(16); this.startHunt(far, G.flags.power ? 'chase' : 'patrol'); }
      if (G.flags.power) { G.objective('화물 엘리베이터로!'); }
      else G.objective(G.inv.fuse >= 3 ? '발전기실로 가라' : `퓨즈 세 개를 찾아라 (${G.inv.fuse || 0}/3)`);
    }
  }

  // ---------- 4층 사건 ----------
  patientBehind() {
    const G = this.G, P = G.P, c = G.C.patient; if (G.flags.patient) return; G.flags.patient = 1;
    // 쪽지를 내려놓는 사이 휠체어가 등 뒤에 와 있다
    const back = V(Math.sin(P.yaw), 0, Math.cos(P.yaw)); let d = 1.25; while (d > .7 && !G.free(P.pos.x + back.x * d, P.pos.z + back.z * d)) d -= .1;
    c.obj.position.set(P.pos.x + back.x * d, 0, P.pos.z + back.z * d); c.obj.rotation.y = Math.atan2(-back.x, -back.z); c.obj.visible = true; c.pose.headUp = 0; c.lookW = 0;
    this.origPatient?.(); G.silence = 3; S.squeak(c.obj.position.clone().setY(.5));
    this.scene = {k: 'behind', t: 0};
  }
  placePatient() { const c = this.G.C.patient; c.obj.position.set(21.4, 0, 1.9); c.obj.rotation.y = Math.PI; c.obj.visible = true; c.pose.headUp = 0; c.lookW = 0; }
  startAngel(restore) {
    const G = this.G, c = G.C.patient; this.angel = {on: true, path: [], pathT: 0, sq: 0, seenT: 0};
    if (restore) { const p = this.farCell(9, [[17, 1, 23, 9]]); c.obj.position.set(p.x, 0, p.z); }
    c.obj.visible = true; c.pose.headUp = .2; c.lookW = .7;
    G.objective(`원장실 문을 열어라 (번호 ${this.code})`, 8);
    G.checkpoint('chart');
  }
  // 지도에 찍을 목표 자리
  goals() {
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
    const G = this.G; G.flags.chase = 1; this.angel.on = false; G.C.patient.obj.visible = false;
    if (!restore) G.checkpoint('key');
    (async () => {
      G.blackout = 1.2; G.blackoutFull = false; S.glass(V(29, 2.6, 16)); G.torchFlicker = 1.2; G.silence = 1.5;
      await G.wait(1.3); const c = G.C.long; c.obj.position.set(14.5, 0, 12.5); c.obj.rotation.y = Math.PI / 2; c.obj.visible = true;
      S.scream(V(14.5, 2, 12.5), 1.8); G.objective('계단으로 도망쳐라!', 6);
      const sd = G.LV.F4.doors.find(d => d.lock === 'key'); sd.unlocked = 1;
      this.startHunt(V(14.5, 0, 12.5), 'chase', 3.25); this.chasing = true;
    })();
  }
  descend() {
    const G = this.G; if (this.going) return; this.going = 1; G.P.frozen = true; S.step(1, 0, 0);
    (async () => { G.fade(1, .6); this.hunt.on = false; await G.wait(.8); for (const k in G.C) G.C[k].obj.visible = false; S.slam(null); G.setLevel('B1'); G.placePlayer(G.LV.B1.def.spawn, 0); G.P.yaw = Math.PI; G.tension = 0; this.chasing = false;
      const d = G.LV.B1.doors.find(q => q.lock === 'jam'); d.want = 0; await G.wait(1.2); G.P.frozen = false; G.fade(0, 2.5); this.going = 0; G.checkpoint('b1'); await G.wait(1.5); G.say('계단 문이 뒤에서 잠겼다… 저 위에서 무언가 문을 긁는다.', 4.5); S.knock(V(43, 3, 8), 4); await G.wait(5); G.objective('지하에서 나갈 길을 찾아라'); })();
  }

  // ---------- 지하 사건 ----------
  morgueRise() {
    const G = this.G; if (G.flags.rise) return; G.flags.rise = 1; G.silence = 3;
    const B = G.LV.B1, gur = B.extra.gurney.find(g => Math.abs(g.position.x - 11) < .5);
    (async () => {
      await G.wait(2.2); S.creak(V(11, 1, 4.5), .6); await G.wait(.8);
      // 들것의 시신이 일어난다
      gur.children.slice(-3).forEach(m => m.visible = false);
      const c = G.C.long; c.obj.position.set(11, .62, 4.5); c.obj.rotation.y = -.2 + Math.PI; c.obj.visible = true; c.play('LayToIdle', 0, .8); c.pose.calm = 1; c.lookW = 0; c.look = G.cam.position;
      S.growl(V(11, 1, 4.5), 2.4, .8); G.tension = .7;
      this.scene = {k: 'rise', t: 0, gur};
    })();
  }
  ceilCrawl() {
    const G = this.G, c = G.C.ceil, P = G.P; if (this.fired.crawl) return; this.fired.crawl = 1;
    c.obj.visible = true; c.obj.position.set(23.5, 2.82, P.pos.z + 8); c.obj.rotation.set(0, 0, Math.PI); c.obj.rotation.y = 0; c.play('Crouch_Fwd_Loop', .1, 1.6);
    S.clicks(c.obj.position, 14); G.silence = 2;
    this.scene = {k: 'crawl', t: 0};
  }
  ceilDrop() {
    const G = this.G, c = G.C.ceil, P = G.P; this.fired.drop = 1;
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
  ride() {
    const G = this.G; this.riding = 1; S.beep(1); this.eOpenWant = 0; S.motor(false);
    (async () => {
      const P = G.P; P.frozen = true;
      // 문이 닫히는 사이 키다리가 덮쳐온다
      const c = G.C.long; this.hunt.on = false; c.obj.visible = true; c.obj.position.set(23.5, 0, 26.5); c.obj.rotation.y = 0; c.play('Sprint_Loop', .1, 1.1); this.scene = {k: 'elev', t: 0};
      P.yaw = Math.PI; P.pitch = 0; await G.wait(2.2); S.slam(V(23.5, 1.4, 31)); P.shake = 1; G.flash(.1); c.obj.visible = false; this.scene = null;
      S.hum(10); await G.wait(2); G.blackout = 1.2; G.blackoutFull = true; S.clicks(V(23.5, 3.2, 31.5), 18); await G.wait(1.5); S.thud(V(23.5, 3.4, 31.5)); P.shake = .5;
      await G.wait(2.5); G.silence = 4; await G.wait(2); S.ding(); G.fade(1, 2.5); await G.wait(2.6); G.win();
    })();
  }
  onHide(h) { const hu = this.hunt; if (hu.on && hu.st === 'chase' && hu.see && G0(this).C.long.obj.position.distanceTo(G0(this).P.pos) < 7) { hu.sawHide = h; } else if (hu.on) { hu.st = hu.st === 'chase' ? 'search' : hu.st; hu.lostT = 0; } }

  // ---------- 길 찾기 ----------
  bfs(from, to) {
    const L = this.G.lv, W = L.GW, H = L.GH, fx = Math.floor(from.x), fz = Math.floor(from.z), tx = Math.floor(to.x), tz = Math.floor(to.z);
    const prev = new Int32Array(W * H).fill(-1), q = [fz * W + fx]; prev[q[0]] = q[0];
    for (let h = 0; h < q.length; h++) { const c = q[h]; if (c === tz * W + tx) break; const x = c % W, z = (c / W) | 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz, n = nz * W + nx; if (nx < 0 || nz < 0 || nx >= W || nz >= H || prev[n] >= 0) continue; if (!(L.passable(nx, nz, true) || (nx === tx && nz === tz))) continue; prev[n] = c; q.push(n); } }
    let c = tz * W + tx; if (prev[c] < 0) return null; const path = []; while (c !== prev[c]) { path.push(V(c % W + .5, 0, ((c / W) | 0) + .5)); c = prev[c]; } return path.reverse();
  }
  farCell(min, avoid = []) {
    const G = this.G, L = G.lv, P = G.P; for (let i = 0; i < 400; i++) { const x = 1 + Math.floor(R() * (L.GW - 2)), z = 1 + Math.floor(R() * (L.GH - 2)); if (!L.passable(x, z, true) || L.cell(x + .5, z + .5) !== '.') continue; const p = V(x + .5, 0, z + .5); if (p.distanceTo(P.pos) < min) continue; if (avoid.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d)) continue; if (this.bfs(p, P.pos)) return p; } return V(L.def.spawn.x, 0, L.def.spawn.z);
  }
  seen(p, h = 1.2) { const c = this.G.cam; this.pm.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.frust.setFromProjectionMatrix(this.pm); const q = p.clone().setY(h); return this.frust.containsPoint(q) && this.G.lv.los(c.position, q); }

  // ---------- 키다리 ----------
  startHunt(p, st = 'patrol', mul) { const h = this.hunt, c = this.G.C.long; Object.assign(h, {on: true, st, path: [], pathT: 0, lostT: 0, known: st === 'chase', speedMul: mul || 0, sawHide: null, idleT: 0}); c.obj.position.copy(p).setY(0); c.obj.visible = true; c.pose.calm = 0; c.lookW = 0; h.last.copy(this.G.P.pos); }
  huntUpdate(dt) {
    const G = this.G, h = this.hunt, c = G.C.long, P = G.P, o = c.obj, L = G.lv; if (!h.on) return;
    const dist = Math.hypot(P.pos.x - o.position.x, P.pos.z - o.position.z), eye = o.position.clone().setY(2.1);
    // 보기: 정면 반원, 숨지 않았을 때. 손전등을 켜면 멀리서도 들킨다.
    const fw = V(Math.sin(o.rotation.y), 0, Math.cos(o.rotation.y)), to = V(P.pos.x - o.position.x, 0, P.pos.z - o.position.z).normalize();
    const range = P.torch ? 11 : P.crouchK > .5 ? 3.5 : 7;
    h.see = !P.hidden && dist < range && (fw.dot(to) > -.1 || dist < 2.5) && L.los(eye, G.cam.position);
    const heard = !P.hidden && P.noise > 0 && dist < P.noise * (L.los(eye, G.cam.position) ? 1.2 : .7);
    if (h.see || (h.st === 'chase' && h.known && dist < 3)) { if (h.st !== 'chase') { S.scream(eye, 1.3); G.P.shake = .3; } h.st = 'chase'; h.last.copy(P.pos); h.lostT = 0; }
    else if (heard && h.st !== 'chase') { h.st = 'hear'; h.last.copy(P.pos); h.pathT = 0; }
    if (h.st === 'chase' && !h.see) { h.lostT += dt; if (h.lostT > (G.powerOn ? 5 : 2.2)) { h.st = 'search'; h.searchT = 6; S.growl(eye, 1.5); } else if (G.powerOn && !P.hidden) h.last.copy(P.pos); }
    // 숨는 걸 봤다면 그 사물함으로
    let target = null, speed = 1.0;
    if (h.sawHide && P.hidden === h.sawHide) { target = V(h.sawHide.x + Math.sin(h.sawHide.r) * .8, 0, h.sawHide.z + Math.cos(h.sawHide.r) * .8); speed = 2.0; if (o.position.distanceTo(target) < .5) { h.sawHide.open = 1; G.kill('long'); return; } }
    else if (h.st === 'chase') { target = h.see ? P.pos : h.last; speed = h.speedMul || (G.powerOn ? 2.8 : 2.5); }
    else if (h.st === 'hear') { target = h.last; speed = 1.5; if (o.position.distanceTo(h.last) < .8) { h.st = 'search'; h.searchT = 4; } }
    else if (h.st === 'search') { h.searchT -= dt; speed = 0; if (h.searchT < 0) { h.st = 'patrol'; h.wp = null; } }
    if (h.st === 'patrol') { if (!h.wp || o.position.distanceTo(h.wp) < .8) { h.idleT = R() < .4 ? 2 + R() * 3 : 0; h.wp = this.farCell(0); for (let i = 0; i < 6 && h.wp.distanceTo(P.pos) > 22; i++) h.wp = this.farCell(0); } target = h.wp; speed = h.idleT > 0 ? 0 : 1.15; h.idleT -= dt; }
    if (P.hidden && !h.sawHide && h.st === 'chase') { h.st = 'search'; h.searchT = 5; }
    // 움직이기
    if (G.grace > 0) speed = 0;
    if (target && speed > 0) {
      h.pathT -= dt; if (h.pathT < 0 || !h.path.length) { h.path = this.bfs(o.position, target) || []; h.path.shift(); h.pathT = h.st === 'chase' ? .3 : 1; }
      let goal = h.path[0] || target; if (h.st === 'chase' && h.see && dist < 4) goal = P.pos;
      const dx = goal.x - o.position.x, dz = goal.z - o.position.z, dl = Math.hypot(dx, dz);
      if (dl < .25 && h.path.length) h.path.shift();
      if (dl > .01) {
        // 닫힌 문은 부수듯 열어젖힌다
        const dcell = L.door(o.position.x + dx / dl * .7, o.position.z + dz / dl * .7); if (dcell && dcell.ang < .9 && !(dcell.lock && !dcell.unlocked)) { dcell.side = o.position.z < dcell.cz ? -1 : 1; dcell.want = 1.75; dcell.slam = true; S.slam(V(dcell.cx, 1, dcell.cz)); }
        const st = Math.min(dl, speed * dt); o.position.x += dx / dl * st; o.position.z += dz / dl * st;
        const yaw = Math.atan2(dx, dz); let dy = yaw - o.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); o.rotation.y += dy * Math.min(1, dt * (h.st === 'chase' ? 9 : 4));
        h.stepD += st; if (h.stepD > (speed > 2.5 ? 1.35 : 1.05)) { h.stepD = 0; S.monStep(o.position.clone().setY(.2), speed > 2.5 ? 1.2 : .8); if (R() < .2) S.drag(o.position.clone().setY(.4)); }
      }
    }
    c.play(speed > 2.5 ? 'Sprint_Loop' : speed > .1 ? 'Walk_Loop' : (R() < .002 ? 'Zombie_Scratch' : c.actName === 'Zombie_Scratch' ? 'Zombie_Scratch' : 'Zombie_Idle_Loop'), .3, speed > 2.5 ? .95 : speed > .1 ? .62 : 1);
    if (c.actName === 'Zombie_Scratch' && c.act.time > c.act.getClip().duration - .1) c.play('Zombie_Idle_Loop');
    c.pose.lean = speed > 2.5 ? .35 : 0; c.look = G.cam.position; c.lookW = h.st === 'chase' ? .8 : 0;
    // 숨소리·으르렁
    h.vT = (h.vT || 2) - dt; if (h.vT < 0) { h.vT = 3 + R() * 5; if (h.st === 'chase') S.growl(eye, 1.2); else if (R() < .6) S.breath(eye, 1.2); else S.clicks(eye, 5); }
    if (dist < .8 && !P.hidden && G.state === 'play' && !(G.grace > 0)) G.kill('long');
    G.tension = Math.max(G.tension, h.st === 'chase' ? 1 : Math.max(0, 1 - dist / 14) * (h.st === 'hear' ? .8 : .55));
  }

  // ---------- 환자(보지 않을 때만 다가온다) ----------
  angelUpdate(dt) {
    const G = this.G, a = this.angel, c = G.C.patient, o = c.obj, P = G.P; if (!a.on || G.lvName !== 'F4') return;
    const dist = Math.hypot(P.pos.x - o.position.x, P.pos.z - o.position.z), vis = this.seen(o.position, .9) || this.seen(o.position, .3);
    c.look = G.cam.position;
    if (!vis && dist > 1) {
      a.pathT -= dt; if (a.pathT < 0 || !a.path.length) { a.path = this.bfs(o.position, P.pos) || []; a.path.shift(); a.pathT = .5; }
      const goal = a.path[0] || P.pos, dx = goal.x - o.position.x, dz = goal.z - o.position.z, dl = Math.hypot(dx, dz), sp = G.grace > 0 ? 0 : dist > 12 ? 1.5 : .75;
      if (dl < .2 && a.path.length) a.path.shift();
      if (dl > .01) { const st = Math.min(dl, sp * dt); o.position.x += dx / dl * st; o.position.z += dz / dl * st; o.rotation.y = Math.atan2(dx, dz); a.sq -= st; if (a.sq < 0) { a.sq = 1.6 + R() * 2; S.squeak(o.position.clone().setY(.4)); } }
      a.moved = true;
    } else if (vis && a.moved) { a.moved = false; if (dist < 4) { G.silence = .4; S.creak(o.position.clone().setY(1), .4); } c.twT.setFromEuler(new THREE.Euler((R() - .5) * .6, (R() - .5) * .8, (R() - .5) * .8)); }
    if (dist < .8 && G.state === 'play' && !(G.grace > 0)) G.kill('patient');
    G.tension = Math.max(G.tension, Math.max(0, 1 - dist / 7) * .7);
  }

  // ---------- 매 프레임 ----------
  update(dt, playing) {
    const G = this.G, P = G.P; G.tension = 0;
    if (!playing) return;
    const sc = this.scene;
    if (G.lvName === 'F4') {
      // 복도에 처음 나서면 먼 끝에 그것이 서 있다
      if (!this.fired.glimpse && P.hasTorch && P.pos.z > 10.6 && P.pos.z < 14) { this.fired.glimpse = 1; const c = G.C.long; c.obj.position.set(39.6, 0, 12.6); c.obj.rotation.y = -Math.PI / 2; c.obj.visible = true; c.play('Zombie_Idle_Loop', 0, .6); c.pose.calm = 1; this.scene = {k: 'glimpse', t: 0, seenT: 0}; G.LV.F4.fixtures.find(f => f.x === 39.5).base = .9; }
      if (sc?.k === 'glimpse') { sc.t += dt; const c = G.C.long; if (this.seen(c.obj.position, 1.6)) sc.seenT += dt; c.look = G.cam.position; c.lookW = Math.min(1, sc.seenT); if (sc.seenT > 1.8 || sc.t > 30 || P.pos.x > 31) { const f = G.LV.F4.fixtures.find(q => q.x === 39.5); f.dead = 1.2; f.base = .2; G.blackout = .25; S.drag(c.obj.position.clone().setY(.3)); setTimeout(() => { c.obj.visible = false; }, 120); this.scene = null; if (sc.seenT > 1.6) { G.tension = .6; S.whisper(V(P.pos.x - Math.sin(P.yaw) * -2, 1.6, P.pos.z - Math.cos(P.yaw) * -2), 2); } } }
      if (sc?.k === 'behind') { const c = G.C.patient; sc.t += dt; if (this.seen(c.obj.position, .9)) { c.pose.headUp = 1; c.lookW = 1; c.look = G.cam.position; S.sting(.9); S.squeak(c.obj.position.clone().setY(.5)); G.P.shake = .5; G.flash(.08); this.scene = {k: 'behind2', t: 0}; } }
      else if (sc?.k === 'behind2') { sc.t += dt; if (sc.t > 1.6) { this.scene = null; this.startAngel(); } }
      if (G.inv.key && P.pos.x > 35 && P.pos.z > 16.5) this.descend();
      if (this.chasing && G.inv.key) { const sd = G.LV.F4.doors.find(d => d.lock === 'key'); if (sd.want < .5 && Math.hypot(P.pos.x - sd.cx, P.pos.z - sd.cz) < 1.6) this.openDoor(sd); }
    } else {
      if (!this.fired.crawl && P.pos.x > 21.5 && P.pos.x < 25 && P.pos.z > 11 && P.pos.z < 17) this.ceilCrawl();
      if (sc?.k === 'crawl') { const c = G.C.ceil; sc.t += dt; const d = c.obj.position.z - P.pos.z; if (d > 3.2) c.obj.position.z -= dt * 2.6; else { c.setSpeed(.0001); c.look = G.cam.position; c.lookW = 1; sc.stop = (sc.stop || 0) + dt; if (sc.stop > .3 && !sc.cl) { sc.cl = 1; S.clicks(c.obj.position, 20); S.sting(.6); } } if ((sc.stop || 0) > 2.2 || sc.t > 7) { G.blackout = .4; G.blackoutFull = true; S.clicks(c.obj.position, 6); c.obj.visible = false; c.setSpeed(1.6); this.scene = null; } c.obj.rotation.y = Math.PI; }
      if (sc?.k === 'drop') { const c = G.C.ceil; sc.t += dt; sc.vy -= 12 * dt; c.obj.position.y = Math.max(0, c.obj.position.y + sc.vy * dt); if (sc.t > 1.7) { G.blackout = .5; G.blackoutFull = true; c.obj.visible = false; this.scene = null; c.pose.twist = 1; c.obj.rotation.set(0, 0, Math.PI); c.play('Crouch_Fwd_Loop', 0, 1.6); } }
      if (sc?.k === 'rise') { const c = G.C.long; sc.t += dt; c.look = G.cam.position; c.lookW = Math.min(1, sc.t / 2); if (sc.t > 2.6) { c.obj.position.y = Math.max(0, .62 - (sc.t - 2.6) * 1.5); } if (sc.t > 3.4) { this.scene = null; c.obj.position.y = 0; this.startHunt(c.obj.position.clone(), 'chase', 3.0); this.hunt.known = true; G.objective('도망쳐라 — 사물함에 숨을 수 있다', 6); G.checkpoint('rise'); } G.tension = .8; }
      if (sc?.k === 'elev') { const c = G.C.long; sc.t += dt; c.obj.position.z = Math.min(30.2, c.obj.position.z + dt * 4.2); c.look = G.cam.position; c.lookW = 1; }
      // 엘리베이터 문
      this.eOpen += ((this.eOpenWant || 0) - this.eOpen) * Math.min(1, dt * 1.2); if (this.eDoors) for (const d of this.eDoors) d.position.x = 23.5 + d.userData.s * (.75 + this.eOpen * 1.45);
      if (this.cabLight) this.cabLight.intensity = G.powerOn ? 3 : 0;
      const open = this.eOpen > .85; for (let x = 22; x <= 24; x++) G.LV.B1.g[31][x] = open ? '.' : 'E';
      if (this.drawerOpen && this.drawer) { this.drawer.position.z += (.9 - this.drawer.position.z) * Math.min(1, dt * 3); }
    }
    this.huntUpdate(dt); this.angelUpdate(dt);
    this.randomEvents(dt);
  }
  // 무작위 공포: 노크, 먼 문 쾅, 등 뒤 속삭임, 전등 터짐, 위층 발소리
  randomEvents(dt) {
    const G = this.G, P = G.P; this.evT -= dt; if (this.evT > 0 || this.scene) return; this.evT = 22 + R() * 28;
    const L = G.lv, back = V(Math.sin(P.yaw), 0, Math.cos(P.yaw)), pick = R();
    if (pick < .2) { const ds = L.doors.filter(d => d.want < .5 && !d.lock && Math.hypot(d.cx - P.pos.x, d.cz - P.pos.z) < 12); const d = ds[Math.floor(R() * ds.length)]; if (d) S.knock(V(d.cx, 1.2, d.cz), 3 + Math.floor(R() * 3)); }
    else if (pick < .38) { const ds = L.doors.filter(d => d.want > .5 && !d.lock && Math.hypot(d.cx - P.pos.x, d.cz - P.pos.z) > 7); const d = ds[Math.floor(R() * ds.length)]; if (d) { d.want = 0; d.slam = true; S.slam(V(d.cx, 1, d.cz)); } }
    else if (pick < .58) S.whisper(V(P.pos.x + back.x * 1.5, 1.7, P.pos.z + back.z * 1.5), 2.5);
    else if (pick < .72) { const fx = L.fixtures.filter(f => f.base > .1 && f.d2 < 100); const f = fx[Math.floor(R() * fx.length)]; if (f) { f.base = 0; S.glass(V(f.x, 2.6, f.z)); G.flash(.06); } else { G.torchFlicker = 1.5; S.flick(); } }
    else if (pick < .86) { if (G.lvName === 'F4') { for (let i = 0; i < 4; i++) setTimeout(() => S.thud(V(P.pos.x + 3 - i * 1.5, 4.5, P.pos.z + 2)), i * 700); } else if (!this.hunt.on || this.hunt.st === 'patrol') S.drag(V(P.pos.x + back.x * 6, .4, P.pos.z + back.z * 6)); }
    else { G.torchFlicker = 1.2; S.flick(); setTimeout(() => S.breath(V(P.pos.x + back.x * 1.2, 1.7, P.pos.z + back.z * 1.2), .8), 400); }
  }
}
const G0 = s => s.G;
