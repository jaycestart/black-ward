// 새 괴물 셋의 움직임: 집도의(벨로 따돌린다) · 조문객(멈춰 서면 지나간다) · 기는 자(빛을 비추면 물러난다)
// 방장(또는 혼자 하는 사람)만 돌리고, 친구 화면은 자리와 상태를 받아 poseOf 로 같은 자세를 만든다.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = Math.random;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export const BEASTS = {
  // 길을 따라 걷기. m: {path, pathT, stepD}. 닫힌 문은 연다(slam 이면 부수듯)
  walk(m, o, to, speed, dt, o2 = {}) {
    const L = this.G.lv, X = this.X; if (speed <= 0 || !(to.x >= 0 && to.z >= 0 && to.x < L.GW && to.z < L.GH)) return 0; // 노릴 사람이 없으면(모두 쪽지를 보는 중) 그 자리에 선다
    m.pathT = (m.pathT || 0) - dt; if (m.pathT < 0 || !m.path?.length) { m.path = this.bfs(o.position, to) || []; m.path.shift(); m.pathT = o2.re || .4; }
    let goal = m.path[0] || to; if (o2.direct && flat(o.position, to) < 3.5 && L.los(o.position.clone().setY(1.2), V(to.x, 1.2, to.z))) goal = to;
    const dx = goal.x - o.position.x, dz = goal.z - o.position.z, dl = Math.hypot(dx, dz); if (dl < .28 && m.path.length) m.path.shift(); if (dl < .01) return 0;
    const d = L.door(o.position.x + dx / dl * .75, o.position.z + dz / dl * .75); if (d && d.ang < .9 && !(d.lock && !d.unlocked)) { d.side = d.sideOf(o.position); d.want = 1.75; const p = V(d.cx, 1, d.cz); if (o2.slam) { d.slam = true; X.slam(p); } else if (!d.opn) { d.opn = 1; X.creak(p, 1.2); setTimeout(() => { d.opn = 0; }, 1500); } if (d.ang < .6) return 0; }
    const s = Math.min(dl, speed * dt); o.position.x += dx / dl * s; o.position.z += dz / dl * s; const y = Math.atan2(dx, dz) - o.rotation.y; o.rotation.y += Math.atan2(Math.sin(y), Math.cos(y)) * Math.min(1, dt * (o2.turn || 5)); m.stepD = (m.stepD || 0) + s; return s;
  },
  roomCell(min, max, from, ok) { const L = this.G.lv; for (let i = 0; i < 300; i++) { const x = 1 + Math.floor(R() * (L.GW - 2)), z = 1 + Math.floor(R() * (L.GH - 2)); if (L.cell(x + .5, z + .5) !== '.' || (ok && !ok(x, z))) continue; const p = V(x + .5, 0, z + .5), d = flat(p, from); if (d < min || d > max) continue; if (this.bfs(from, p)) return p; } return null; },
  // 자세: 상태만 보고 정한다(방장·친구 공통)
  poseOf(k, st, dt, c) {
    const P = c.pose, to = (n, v, r = 5) => { P[n] = (P[n] || 0) + (v - (P[n] || 0)) * Math.min(1, dt * r); };
    if (k === 'mourner') { to('kneel', st === 'weep' || st === 'alert' ? 1 : 0, 3.5); to('reach', st === 'rage' ? 1 : 0, 6); P.calm = st === 'weep' ? 1 : 0; P.noStut = 1; }
    if (k === 'surgeon') { to('saw', st === 'cut' ? 1 : 0, 9); P.calm = 1; P.noStut = 1; }
    if (k === 'crawler') { to('reach', st === 'lunge' ? 1 : 0, 6); c.gaitV = {lunge: 13, flee: 15, stalk: 6, creep: 4}[st] || .6; P.noStut = 1; }
  },
  sees(o, P, range, back = 1.6) { const e = o.position.clone().setY(1.7), d = flat(P.pos, o.position), f = V(Math.sin(o.rotation.y), 0, Math.cos(o.rotation.y)), t = V(P.pos.x - o.position.x, 0, P.pos.z - o.position.z).normalize(); return !P.hidden && d < range && (f.dot(t) > .05 || d < back) && this.G.lv.los(e, P.cam); },

  // ---------- 집도의 ----------
  startSurgeon(p, st = 'round') { if (this.guest) return; const c = this.G.needC('surgeon'); this.surg = {on: true, st, path: [], pathT: 0, wp: null, idle: 0, lost: 0, snd: 2, scr: 4}; c.obj.position.copy(p).setY(0); c.obj.visible = true; c.play('Walk_Loop', 0, .8); c.lookW = 0; },
  // 벨이 울리면 하던 일을 멈추고 그리로 간다
  callSurgeon(p) { const s = this.surg; if (!s.on || s.mad) return; s.st = 'bell'; s.goal = p.clone().setY(0); s.path = []; s.pathT = 0; s.lost = 0; this.X.growl(this.G.C.surgeon.obj.position.clone().setY(1.7), .8, 1.5); },
  surgeonUpdate(dt) {
    const s = this.surg; if (!s.on) return; const G = this.G, c = G.C.surgeon, o = c.obj, X = this.X, D = G.D;
    if (this.held('surgeon', dt, () => this.startSurgeon(this.farCell(14)))) return;
    const P = s.tg = this.target(o, s.st === 'chase' ? s.tg : null), dist = flat(P.pos, o.position), see = this.sees(o, P, (P.torch ? 10 : P.crouchK > .5 ? 3.5 : 6.5) * D.see), hear = !P.hidden && P.noise > 0 && dist < P.noise * .75;
    let sp = 0, to = null;
    if (s.st !== 'chase' && s.st !== 'bell' && !(G.grace > 0) && (see || hear) || (s.st === 'bell' && see && dist < 1.8)) { s.st = 'chase'; s.lost = 0; s.path = []; X.scrape(o.position.clone().setY(1.4)); X.breath(o.position.clone().setY(1.7), 1.6); if (P === G.P) P.shake = .25; if (P === G.P && !G.flags.hintBell) { G.flags.hintBell = 1; G.say('뛰지 않는다. 대신 끝까지 따라온다. 호출 벨로 따돌리자.', 4.5); } }
    if (s.st === 'chase') {
      to = P.hidden ? V(P.hidden.x + Math.sin(P.hidden.r) * .8, 0, P.hidden.z + Math.cos(P.hidden.r) * .8) : P.pos; sp = (s.mad ? 2.55 : 1.95) * D.sp; c.lookW = .8;
      if (!see && !P.hidden) { s.lost += dt; if (s.lost > 11 && dist > 9 && !s.mad) { s.st = 'round'; s.wp = null; } } else s.lost = Math.max(0, s.lost - dt * 2);
      if (P.hidden && flat(o.position, to) < .55) { P.hidden.open = 1; this.hit(P, 'surgeon'); return; }
    } else if (s.st === 'bell') { to = s.goal; sp = 2.1; c.lookW = 0; if (flat(o.position, to) < 1.1) { s.st = 'work'; s.idle = 7; } }
    else if (s.st === 'work') { s.idle -= dt; o.rotation.y += Math.sin(G.t * .8) * dt * .5; if (s.idle < 0) { s.st = 'round'; s.wp = null; } }
    else { c.lookW = 0; if (!s.wp || flat(o.position, s.wp) < .8) { s.idle = s.wp ? 1.5 + R() * 3 : 0; s.wp = this.roomCell(5, 40, o.position, (x, z) => flat(V(x, 0, z), P.pos) < 20) || this.farCell(0); s.path = []; } if (s.idle > 0) s.idle -= dt; else { to = s.wp; sp = 1.15; } }
    if (G.grace > 0 && s.st === 'chase') sp *= .4;
    if (to && sp) this.walk(s, o, to, sp, dt, {direct: s.st === 'chase', turn: 4});
    if (s.stepD > .82) { s.stepD = 0; X.monStep(o.position.clone().setY(.2), s.st === 'chase' ? 1.1 : .8); }
    s.cut = s.st === 'chase' && dist < 2.1; c.play(sp > .1 ? 'Walk_Loop' : 'Idle_Loop', .3, sp > 1.6 ? 1.25 : sp > .1 ? .78 : .6); c.look = P.cam;
    s.scr -= dt; if (s.scr < 0) { s.scr = 4 + R() * 5; if (dist < 22) X.scrape(o.position.clone().setY(1.1)); } s.snd -= dt; if (s.snd < 0) { s.snd = 3.4; X.breath(o.position.clone().setY(1.7), .9); }
    if (dist < .85 && !P.hidden && this.can(P)) this.hit(P, 'surgeon');
    this.poseOf('surgeon', s.cut ? 'cut' : s.st, dt, c); G.tension = Math.max(G.tension, s.st === 'chase' ? Math.max(.55, 1.15 - dist / 18) : Math.max(0, 1 - dist / 12) * .5);
  },

  // ---------- 조문객 ----------
  startMourner(p, spots) { if (this.guest) return; const c = this.G.needC('mourner'); this.mourn = {on: true, st: 'weep', wake: 0, t: 0, path: [], pathT: 0, spots, last: V(), cry: 0}; c.obj.position.copy(p).setY(0); c.obj.rotation.set(0, R() * 6, 0); c.obj.visible = true; c.pose.kneel = 1; c.play('Sitting_Idle_Loop', 0, .5); c.lookW = 0; },
  mournUpdate(dt) {
    const m = this.mourn; if (!m.on) return; const G = this.G, c = G.C.mourner, o = c.obj, X = this.X, D = G.D;
    if (this.held('mourner', dt, () => this.startMourner(this.weepSpot(9), m.spots))) return;
    const all = this.co.on ? this.co.alive() : [G.P]; m.t += dt; const P = m.tg = this.target(o, m.st === 'rage' ? m.tg : null), dist = flat(P.pos, o.position); let gain = 0, touch = false;
    if (!(G.grace > 0)) for (const p of all) { if (p.hidden) continue; const d = flat(p.pos, o.position), n = p.noise * 1.15 * D.see; if (n > d) gain = Math.max(gain, (n - d) / n * 1.9); if (d < 1.05 && (p.noise > 0 || d < .7)) touch = true; }
    if (m.st === 'weep') {
      m.wake = Math.max(0, m.wake + (gain || -.22) * dt); c.play('Sitting_Idle_Loop', .5, .5); m.cry -= dt; if (m.cry < 0) { m.cry = 2.6 + R() * 1.4; X.cry(o.position.clone().setY(.8), Math.max(.35, 1 - m.wake * .6)); }
      if (touch || m.wake > 1) { m.st = touch ? 'rise' : 'alert'; m.t = 0; m.quiet = 0; G.silence = 1.8; if (dist < 12 && !G.flags.hintMourn) { G.flags.hintMourn = 1; G.say('울음이 멈췄다. 움직이지 마!', 3); } }
    } else if (m.st === 'alert') { c.lookW = Math.min(1, c.lookW + dt * 2); c.look = P.cam; if (gain > 0) m.quiet += dt; if (m.quiet > .35) { m.st = 'rise'; m.t = 0; } else if (m.t > 2.2) { m.st = 'weep'; m.wake = .45; c.lookW = 0; } }
    else if (m.st === 'rise') { c.play('Idle_Loop', .3, 1); c.lookW = 1; c.look = P.cam; if (!m.scr) { m.scr = 1; X.scream(o.position.clone().setY(1.5), 1.5); X.sting(.6); if (dist < 14) G.P.shake = .5; } if (m.t > .75) { m.st = 'rage'; m.t = 0; m.scr = 0; m.last.copy(P.pos); m.still = 0; m.path = []; } }
    else if (m.st === 'rage') {
      const mv = !P.hidden && (P.noise > 0 || (P.spd || P.sp || 0) > .3) && dist < 16; if (mv) { m.last.copy(P.pos); m.still = 0; } else m.still += dt;
      const dl = flat(o.position, m.last); c.play('Sprint_Loop', .2, 1.05); c.look = P.cam; c.lookW = mv ? 1 : .2;
      if (dist < .95 && this.can(P) && m.still < .45) { this.hit(P, 'mourner'); m.st = 'sniff'; m.t = 0; return; }
      if ((m.still > .45 && (dl < 1.1 || dist < 1.1)) || m.t > 15 || (m.still > 5)) { m.st = 'sniff'; m.t = 0; X.breath(o.position.clone().setY(1.5), 1.6); } else this.walk(m, o, m.last, (G.grace > 0 ? 0 : 3.45) * D.sp, dt, {direct: 1, slam: 1, turn: 9, re: .25});
      if (m.stepD > 1.2) { m.stepD = 0; X.drag(o.position.clone().setY(.3)); }
    } else if (m.st === 'sniff') {
      c.play('Idle_Loop', .25, .7); c.look = P.cam; c.lookW = Math.sin(m.t * 1.4) * .5 + .5; for (const p of all) { const d = flat(p.pos, o.position); if (m.t > .5 && !p.hidden && !(G.grace > 0) && (p.noise > 1 || (p.spd || p.sp || 0) > .5) && d < 9) { m.st = 'rage'; m.t = 0; m.still = 0; m.last.copy(p.pos); X.scream(o.position.clone().setY(1.5), .8); break; } }
      if (m.st === 'sniff' && m.t > 3.4) { m.st = 'leave'; m.goal = this.weepSpot(5); m.path = []; }
    } else if (m.st === 'leave') { c.play('Walk_Loop', .4, .8); c.lookW = 0; this.walk(m, o, m.goal, 1.7, dt); m.cry -= dt; if (m.cry < 0) { m.cry = 3; X.cry(o.position.clone().setY(1.4), .6); } if (gain > .55 && m.t > 2) { m.st = 'rise'; m.t = 0; } if (flat(o.position, m.goal) < .5) { m.st = 'weep'; m.wake = 0; } }
    this.poseOf('mourner', m.st, dt, c); G.tension = Math.max(G.tension, m.st === 'rage' ? Math.max(.5, 1.2 - dist / 16) : m.st === 'alert' || m.st === 'rise' || m.st === 'sniff' ? Math.max(0, .9 - dist / 16) : Math.max(m.wake * .5, Math.max(0, 1 - dist / 8) * .3));
  },
  weepSpot(min) { const m = this.mourn, P = this.G.P, all = (m.spots || []).filter(s => this.G.lv.passable(s[0] | 0, s[1] | 0, true)).map(s => V(s[0], 0, s[1])), ok = all.filter(s => flat(s, P.pos) > min); const L = ok.length ? ok : all; return L[Math.floor(R() * L.length)] || this.farCell(min); },

  // ---------- 기는 자 ----------
  startCrawler(p, wait = 6) { if (this.guest) return; const c = this.G.needC('crawler'); this.crawl = {on: true, st: 'creep', path: [], pathT: 0, wait, lit: 0, goal: null, snd: 2, t: 0}; c.obj.position.copy(p).setY(0); c.obj.visible = true; c.play('Idle_Loop', 0, .5); c.lookW = 0; },
  inLight(p) { const ch = this.chs?.CR; return this.G.lvName === 'CR' && ((this.G.lv.def.lab(Math.floor(p.x), Math.floor(p.z)) && !ch?.dark) || this.G.lv.def.br.some(([x, z], i) => this.G.flags['br' + i] && Math.hypot(p.x - x, p.z - z) < 3.7)); },
  crawlUpdate(dt) {
    const w = this.crawl; if (!w.on) return; const G = this.G, c = G.C.crawler, o = c.obj, X = this.X, D = G.D, L = G.lv;
    if (this.held('crawler', dt, () => this.startCrawler(this.farCell(13), 9))) return;
    const all = this.co.on ? this.co.alive() : [G.P], eye = o.position.clone().setY(.45), P = w.tg = this.target(o, w.st === 'lunge' ? w.tg : null), dist = flat(P.pos, o.position); w.t += dt;
    const shine = p => { const a = eye.clone().sub(p.cam), l = a.length(); return p.torch && !p.hidden && l < 9.5 && (p === G.P ? G.cam.getWorldDirection(V()) : p.dir).dot(a.divideScalar(l)) > .9 && L.los(p.cam, eye); };
    const lit = all.some(shine) || this.inLight(o.position); w.lit = lit ? w.lit + dt : Math.max(0, w.lit - dt * 2); const flee = () => { w.st = 'flee'; w.t = 0; w.path = []; w.goal = this.farCell(12); X.hiss(eye); }; let sp = 0, to = null;
    if (w.st !== 'flee' && w.lit > (w.st === 'lunge' ? .3 : .45) / D.see) { flee(); if (dist < 9 && !G.flags.hintCrawl) { G.flags.hintCrawl = 1; G.say('빛을 싫어한다. 비추면 물러난다!', 3.5); } }
    if (w.st === 'flee') { to = w.goal; sp = 4.6; if (w.t > 7 || flat(o.position, w.goal) < 1) { w.st = 'creep'; w.wait = (5 + R() * 7) / D.sp; w.goal = null; w.t = 0; } }
    else if (w.st === 'creep') { w.wait -= dt; if (!w.goal || flat(o.position, w.goal) < .8) w.goal = this.roomCell(6, 13, P.pos, (x, z) => !this.inLight({x: x + .5, z: z + .5})) || this.farCell(6); to = w.goal; sp = 1.5; if (w.wait < 0 && !(G.grace > 0) && !P.hidden && !this.inLight(P.pos)) { w.st = 'stalk'; w.path = []; w.t = 0; } }
    else if (w.st === 'stalk') { to = P.pos; sp = 1.9 * D.sp; if (this.inLight(P.pos) || P.hidden || w.t > 26) { w.st = 'creep'; w.wait = 5; w.goal = null; } else if (dist < 4.2 && L.los(eye, P.cam)) { w.st = 'coil'; w.t = 0; X.clicks(eye, 16); } }
    else if (w.st === 'coil') { if (w.t > .7) { w.st = 'lunge'; w.t = 0; w.path = []; X.scream(eye, .9); if (P === G.P) P.shake = .35; } }
    else if (w.st === 'lunge') { to = P.pos; sp = 3.9 * D.sp; if (this.inLight(P.pos) || P.hidden || w.t > 5) flee(); }
    if (G.grace > 0 && w.st !== 'flee') sp *= .3;
    if (to && sp) this.walk(w, o, to, sp, dt, {direct: w.st === 'lunge', turn: 8, slam: 1, re: .35}); const wet = this.wade(o.position.x, o.position.z); o.position.y += ((wet ? -.16 : 0) - o.position.y) * Math.min(1, dt * 5);
    if (w.stepD > .9) { w.stepD = 0; wet ? X.sloshAt(eye) : X.scuff(eye, w.st === 'lunge' || w.st === 'flee' ? 1.2 : .6); }
    c.look = P.cam; c.lookW = w.st === 'flee' ? 0 : .9; w.snd -= dt; if (w.snd < 0) { w.snd = 3 + R() * 4; if (dist < 18) R() < .5 ? X.clicks(eye, 7) : X.breath(eye, .9); }
    if (dist < .95 && w.st === 'lunge' && this.can(P)) { this.hit(P, 'crawler'); flee(); }
    this.poseOf('crawler', w.st, dt, c); G.tension = Math.max(G.tension, w.st === 'lunge' ? 1 : w.st === 'coil' ? .85 : w.st === 'stalk' ? Math.max(.2, 1 - dist / 14) * .7 : Math.max(0, 1 - dist / 9) * .4);
  },
};
