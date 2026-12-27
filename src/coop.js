// 같이 하기: 방장이 괴물을 움직이고, 모두가 자기 몸과 손전등을 움직인다. 이야기 진행(깃발·문)은 함께 쓴다.
import * as THREE from 'three';
import {LINK} from './link.js';
import {makeCreature} from './creatures.js';
import {S} from './audio.js';
import {CH} from './book.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), $ = id => document.getElementById(id);
const TINT = [0x9a3a30, 0x3a5f92, 0x47784c, 0xa07f2c], CSS = ['#e0685c', '#6aa2e8', '#74c884', '#e0bc58'];
const LOCAL = /^(torch|nurseHint|hint|n_|stTry|chTry|tbKnown)/, SHARED = ['long', 'patient', 'nurse', 'surgeon', 'mourner', 'crawler'];
const r2 = v => Math.round(v * 100) / 100;

export class Coop {
  constructor(G) {
    this.G = G; this.on = false; this.host = true; this.id = 0; this.link = null; this.names = {}; this.pl = new Map(); this.fl = {}; this.rep = 0; this.revive = null; this.t = 0; this.lost = 0; this.playing = false;
    this.ui();
  }
  // ---------- 방 ----------
  ui() {
    const nm = $('cName'); nm.value = localStorage.getItem('bw_name') || '';
    const name = () => { const n = LINK.cleanName(nm.value); try { localStorage.setItem('bw_name', nm.value.trim()); } catch (e) {} return n; };
    const page = p => { for (const k of ['cMenu', 'cRoom']) $(k).classList.toggle('hidden', k !== p); };
    this.msg = t => { $('cMsg').textContent = t || ''; };
    $('coopBtn').onclick = () => { $('title').classList.add('hidden'); $('coop').classList.remove('hidden'); page('cMenu'); this.msg(''); };
    $('cBack').onclick = () => { this.leave(); $('coop').classList.add('hidden'); $('title').classList.remove('hidden'); };
    $('cMake').onclick = () => {
      this.leave(); this.host = true; this.id = 0; this.names = {0: name()}; page('cRoom'); $('cCode').textContent = '····'; $('cGo').classList.remove('hidden'); $('cOpt').classList.remove('hidden'); this.opts(); this.msg('방을 만드는 중…'); this.list();
      const tok = this.tok = {}, my = f => (...a) => { if (this.tok === tok) f(...a); };
      this.link = LINK.host(this.names[0], {
        code: my(c => { this.code = c; $('cCode').textContent = c; this.msg('친구에게 이 번호를 알려 주세요.'); }),
        join: my((id, n) => { this.names[id] = n; this.who(); if (this.playing) { this.add(id); this.link.to(id, this.full(id)); this.G.say(n + ' 님이 들어왔다.', 3); } }),
        msg: my((id, o) => this.recv(id, o)), drop: my(id => { const p = this.pl.get(id); if (p) p.away = true; }),
        back: my(id => { const p = this.pl.get(id); if (p) p.away = false; this.who(); if (this.playing) this.link.to(id, this.full(id)); }),
        gone: my(id => { const n = this.names[id]; delete this.names[id]; this.drop(id); this.who(); if (this.playing) this.G.say((n || '친구') + ' 님이 나갔다.', 3); }),
        fail: my(w => { this.link = null; page('cMenu'); this.msg(LINK.WHY[w] || '방을 만들지 못했어요.'); }),
      });
    };
    $('cJoin').onclick = () => {
      const c = $('cNum').value.replace(/\D/g, ''); if (c.length !== 4) return this.msg('방 번호 네 자리를 적어 주세요.');
      this.leave(); this.host = false; this.msg('방을 찾는 중…'); const me = name(), tok = this.tok = {}, my = f => (...a) => { if (this.tok === tok) f(...a); };
      this.link = LINK.guest(c, me, {
        ready: my(() => { page('cRoom'); $('cCode').textContent = c; $('cGo').classList.add('hidden'); $('cOpt').classList.add('hidden'); this.msg('방장이 시작하기를 기다리는 중…'); }),
        msg: my(o => this.recv(0, o)), drop: my(() => { this.lost = 1; if (this.playing) this.G.say('연결이 끊겨 다시 잇는 중…', 30); }), back: my(() => { this.lost = 0; if (this.playing) this.G.say('다시 이어졌다.', 2); }),
        fail: my(w => { this.link = null; if (this.playing) this.alone(LINK.WHY[w]); else { page('cMenu'); this.msg(LINK.WHY[w] || '들어가지 못했어요.'); } }),
      });
    };
    $('cNum').addEventListener('keydown', e => { if (e.key === 'Enter') $('cJoin').click(); });
    $('cGo').onclick = () => { if (Object.keys(this.names).length < 2) return this.msg('친구가 한 명은 들어와야 시작할 수 있어요.'); const v = $('cLv').value, lv = /^\d/.test(v) ? '' : v, d = this.G.book.d.diff; this.what = {start: lv || 'F4', night: lv ? 0 : +v, run: {sel: lv === 'F4' ? 0 : 1, diff: d, dark: 0, hid: 0}}; this.start(this.G.story.code); for (const id in this.names) if (+id) this.link.to(+id, this.full(+id, true)); };
    $('leave').onclick = () => { this.link?.close(); setTimeout(() => location.reload(), 300); };
    this.page = page;
  }
  // 방장이 고르는 것: 어느 장부터, 어느 난이도로(깬 장만 고를 수 있다)
  opts() {
    const d = this.G.book.d, L = $('cLv'); L.innerHTML = ''; const add = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; L.append(o); };
    for (const c of CH) if (d.c[c.lv]) add(c.lv, `${c.n} ${c.t}`); if (d.a.clear) for (let n = 1; n <= (d.night || 0) + 1; n++) add(n, `새벽까지 버티기 · ${n}번째 밤`);
  }
  leave() { this.tok = null; this.link?.close(); this.link = null; this.code = ''; }
  who() { for (const id in this.names) if (+id) this.link?.to(+id, {t: 'who', n: this.names, me: +id}); this.list(); this.sync(); }
  list() { $('cList').innerHTML = ''; for (const id in this.names) { const d = document.createElement('div'); d.style.color = CSS[id]; d.textContent = '● ' + this.names[id] + (+id === 0 ? ' (방장)' : '') + (+id === this.id ? ' — 나' : ''); $('cList').append(d); } }
  sync() { if (!this.playing) return; for (const id in this.names) if (+id !== this.id && !this.pl.has(+id)) this.add(+id); for (const id of [...this.pl.keys()]) if (!(id in this.names)) this.drop(id); }
  // 지금까지의 진행 전부(시작·늦게 들어온 친구·다시 이어진 친구)
  full(id, fresh) { const G = this.G, st = G.story; return {t: 'go', id, code: st.code, n: this.names, fresh: !!fresh, lv: G.lvName, w: this.what, nt: G.night.on ? [G.night.n, G.night.t, G.night.h, G.night.at, G.night.done] : 0, f: this.flags(), d: G.LVN.map(k => G.LV[k]?.ready ? G.LV[k].doors.map(d => [r2(d.want), d.unlocked ? 1 : 0, d.side || 1]) : 0)}; }
  flags() { const o = {}; for (const k in this.G.flags) if (!LOCAL.test(k)) o[k] = this.G.flags[k]; return o; }
  start(code, late) {
    const G = this.G; this.on = true; this.playing = true; G.story.setCode(code); G.story.guest = !this.host; $('coop').classList.add('hidden'); document.body.classList.add('coop');
    this.sync(); this.fl = {}; for (const k in G.flags) this.fl[k] = G.flags[k]; for (const L of Object.values(G.LV)) for (const d of L.doors) d.nw = this.dk(d); this.last = {};
    const w = this.what || {start: 'F4', night: 0, run: {}}; G.setRun(0, w.run); G.beginCoop(w.start, w.night, late);
  }
  dk(d) { return r2(d.want) + '|' + (d.unlocked ? 1 : 0); }
  // 방장이 사라지면 혼자 이어서 한다
  alone(why) {
    const G = this.G; this.on = false; this.playing = false; this.host = true; G.story.guest = false; document.body.classList.remove('coop'); for (const id of [...this.pl.keys()]) this.drop(id);
    G.P.down = false; G.coopRespawn(); G.say((why || '방장과 연결이 끊겼어요.') + ' 혼자 이어서 합니다.', 6);
  }
  // ---------- 친구의 몸 ----------
  add(id) {
    if (this.pl.has(id)) return; const G = this.G, av = makeCreature('friend', TINT[id]); G.scene.add(av.obj); av.obj.visible = false; av.play('Idle_Torch_Loop', 0, 1);
    const l = new THREE.SpotLight(0xfff0d8, 0, 16, .5, .6, 1.7); l.map = null; G.scene.add(l, l.target);
    const glow = av.lens;
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.font = 'bold 34px "Malgun Gothic",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 7; x.strokeStyle = '#000'; x.strokeText(this.names[id] || '친구', 128, 32); x.fillStyle = CSS[id]; x.fillText(this.names[id] || '친구', 128, 32);
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false, opacity: .8})); tag.scale.set(.8, .2, 1); tag.position.y = 2.02; av.obj.add(tag);
    const p = {id, av, l, glow, tag, pos: V(-99, 0, -99), to: V(-99, 0, -99), yaw: 0, tyaw: 0, pitch: 0, hidden: null, torch: false, noise: 0, crouchK: 0, dead: false, busy: true, away: false, lv: '', cam: V(), dir: V(0, 0, 1), sp: 0, seen: false};
    G.addInter({lv: 'any', p: p.pos, r: 2.4, co: 1, fr: p, label: () => (this.names[id] || '친구') + ' 일으키기', on: () => this.on && p.dead && p.lv === G.lvName && !this.revive, use: () => { this.revive = {p, t: 0}; S.pickup(); }}); p.inter = G.inter.at(-1); p.inter.p = p.head = V();
    this.pl.set(id, p);
  }
  drop(id) { const p = this.pl.get(id); if (!p) return; this.pl.delete(id); this.G.scene.remove(p.av.obj, p.l, p.l.target); this.G.delInter(p.inter); if (this.revive?.p === p) this.revive = null; }
  // 괴물이 노릴 수 있는 사람들
  alive() { const G = this.G, me = G.P, out = []; if (!me.dead && !me.down && !me.busy) out.push(me); if (this.on) for (const p of this.pl.values()) if (!p.dead && !p.busy && !p.away && p.seen && p.lv === G.lvName) out.push(p); return out; }
  mates() { return [...this.pl.values()].filter(p => p.seen && p.lv === this.G.lvName); }
  // ---------- 주고받기 ----------
  ev(k, a) { if (this.on) this.link?.send({t: 'e', k, a, f: this.id}); }
  pack() { const P = this.G.P, L = this.G.lv; return [r2(P.pos.x), r2(P.pos.z), r2(P.yaw), r2(P.pitch), (P.torch ? 1 : 0) | (P.dead || P.down ? 2 : 0) | (P.busy ? 4 : 0) | (P.running ? 8 : 0), P.hidden ? L.hides.indexOf(P.hidden) : -1, r2(P.noise), r2(P.crouchK), this.G.LVN.indexOf(this.G.lvName), r2(Math.hypot(P.vel.x, P.vel.z))]; }
  put(id, a) {
    const p = this.pl.get(id); if (!p || !Array.isArray(a)) return; const G = this.G, lv = G.LVN[a[8]] || 'F4'; p.to.set(a[0], 0, a[1]); p.tyaw = a[2]; p.pitch = a[3]; p.torch = !!(a[4] & 1); p.dead = !!(a[4] & 2); p.busy = !!(a[4] & 4); p.running = !!(a[4] & 8); p.noise = Math.max(p.noise * .5, a[6]); p.crouchK = a[7]; p.sp = a[9];
    if (!p.seen || lv !== p.lv || p.pos.distanceTo(p.to) > 5) { p.pos.copy(p.to); p.yaw = p.tyaw; } p.lv = lv; p.seen = true;
    const h = a[5] >= 0 ? G.LV[lv]?.hides[a[5]] || null : null;
    if (h !== p.hidden) { const q = h || p.hidden; p.hidden = h; q.open = 1; if (lv === G.lvName) S.locker(V(q.x, 1, q.z)); setTimeout(() => { q.open = 0; }, 500); if (h && this.host) G.story.hideSeen(p, h); }
  }
  recv(from, o) {
    const G = this.G, st = G.story;
    if (o.t === 'who') { this.names = o.n; if (o.me) this.id = o.me; this.list(); this.sync(); return; }
    if (o.t === 'go' && !this.host) { this.id = o.id; this.names = o.n; const first = !this.playing; this.what = o.w; if (first) this.start(o.code, !o.fresh); this.lost = 0; const nt = o.nt, moved = o.lv !== G.lvName;
      if (!o.fresh && o.lv !== G.lvName) { st.hideAll(); st.going = 0; if (!nt) G.setLevel(o.lv); }
      if (!nt) { this.merge(o.f, true); if (st.ch()) st.ch().sync(st); } o.d.forEach((a, i) => a && a.forEach((q, j) => this.door([i, j, ...q])));
      if (!o.fresh && nt && first) { G.night.start(nt[0]); G.night.t = nt[1]; if (nt[3]) { G.night.hour(nt[2], ...nt[3]); if (nt[4]) G.night.stamped(); } }
      else if (!o.fresh && !nt && (first || moved)) G.coopRespawn(true); return; }
    if (!this.playing) return;
    if (o.t === 'p' && this.host) return this.put(from, o.a);
    if (o.t === 's' && !this.host) { for (const id in o.p) if (+id !== this.id) this.put(+id, o.p[id]); this.mon = o.m; for (const k of SHARED) if (o.m[k]) o.m[k].at = this.t; st.mirror(o.m); return; }
    if (o.t === 'e') {
      if (this.host) { o.f = from; for (const id of this.pl.keys()) if (id !== from) this.link.to(id, o); }
      const a = o.a;
      if (o.k === 'f') this.merge(a);
      else if (o.k === 'd') this.door(a);
      else if (o.k === 'angel') { if (this.host) st.startAngel(false, V(a[0], 0, a[1])); }
      else if (o.k === 'say' && a[0] === this.id) G.say(a[1], a[2]);
      else if (o.k === 'descend') st.descend(true);
      else if (o.k === 'ride') st.ride(true);
      else if (o.k === 'next') st.next(a, true);
      else if (o.k === 'end') st.finish(a, true);
      else if (o.k === 'ask') { if (this.host) st.doAsk(...a); }
      else if (o.k === 'bell') st.ringBell(a);
      else if (o.k === 'nh') { if (G.night.on) { G.night.t = a[3]; G.night.hour(a[0], a[1], a[2]); } }
      else if (o.k === 'nst') G.night.stamped();
      else if (o.k === 'nmiss') G.say('도장을 찍지 못했다. 하나가 더 깨어났다…', 4);
      else if (o.k === 'nwin') G.night.win();
      else if (o.k === 'nagain') G.night.again(a);
      else if (o.k === 'phone') { st.ringing = 0; st.phoneT = 0; st.fired.phone = 1; }
      else if (o.k === 'kill' && a[0] === this.id) G.kill(a[1]);
      else if (o.k === 'up' && a === this.id) this.stand();
      else if (o.k === 'snd' && a[0] in S) S[a[0]](Array.isArray(a[1]) ? V(...a[1]) : a[1], ...a.slice(2));
      else if (o.k === 'respawn') { G.coopRespawn(); }
    }
  }
  door([lv, i, want, un, side]) { const nm = this.G.LVN[lv], d = this.G.LV[nm]?.ready && this.G.LV[nm].doors[i]; if (!d) return; if (un && !d.unlocked) { d.unlocked = 1; this.G.story.lamp(d); } if (Math.abs(d.want - want) > .1 && nm === this.G.lvName) S.creak(V(d.cx, 1, d.cz), want > d.want ? 1 : .7); d.want = want; d.side = side; d.nw = this.dk(d); }
  merge(f, quiet) { const G = this.G; for (const k in f) { if (LOCAL.test(k)) continue; this.fl[k] = f[k]; if (G.flags[k] === f[k] || (typeof f[k] === 'number' && G.flags[k] > f[k])) continue; G.flags[k] = f[k]; G.story.gotFlag(k, f[k], quiet); } }
  // 소리: 방장의 괴물이 내는 소리를 친구들도 듣는다
  snd(n, p, ...a) { S[n](p, ...a); if (this.on && this.host) this.ev('snd', [n, p && p.isVector3 ? [r2(p.x), r2(p.y), r2(p.z)] : p ?? null, ...a]); }
  hit(P, who) { if (P === this.G.P) this.G.kill(who); else { P.dead = true; this.ev('kill', [P.id, who]); } }
  // ---------- 쓰러짐과 일으키기 ----------
  fall() { const G = this.G; G.P.down = true; G.P.torch = false; $('pause').classList.add('hidden'); this.downT = 0; $('downed').classList.remove('hidden'); G.state = 'play'; G.lock(); this.net(true); }
  stand() { const G = this.G; if (!G.P.down) return; G.P.down = G.P.dead = false; G.P.torch = !G.run.dark; G.P.stam = 1; G.grace = 4; $('downed').classList.add('hidden'); G.fade(0, .4); S.breath(G.cam.position.clone(), 1); G.say('다시 일어섰다. 가자!', 2.5); this.net(true); }
  // ---------- 매 프레임 ----------
  net(now) {
    const G = this.G; if (!this.on || !this.link) return; const relay = this.host ? [...this.pl.keys()].some(id => this.link.relay(id)) : this.link.relay;
    // 깃발과 문이 바뀌었으면 알린다
    const f = {}; let n = 0; for (const k in G.flags) if (!LOCAL.test(k) && this.fl[k] !== G.flags[k]) { f[k] = this.fl[k] = G.flags[k]; n++; } if (n) this.ev('f', f);
    G.LVN.forEach((lv, i) => G.LV[lv]?.ready && G.LV[lv].doors.forEach((d, j) => { const k = this.dk(d); if (d.nw === undefined) d.nw = k; if (d.nw !== k) { d.nw = k; this.ev('d', [i, j, r2(d.want), d.unlocked ? 1 : 0, d.side || 1]); } }));
    if (!now && this.t < this.next) return; this.next = this.t + (relay ? .25 : .07);
    if (!this.host) return this.link.send({t: 'p', a: this.pack()});
    const p = {0: this.pack()}; for (const q of this.pl.values()) if (q.seen) p[q.id] = [r2(q.to.x), r2(q.to.z), r2(q.tyaw), r2(q.pitch), (q.torch ? 1 : 0) | (q.dead ? 2 : 0) | (q.busy || q.away ? 4 : 0) | (q.running ? 8 : 0), q.hidden ? G.LV[q.lv].hides.indexOf(q.hidden) : -1, r2(q.noise), r2(q.crouchK), G.LVN.indexOf(q.lv), r2(q.sp)];
    this.link.send({t: 's', p, m: G.story.snap()});
  }
  update(dt) {
    this.t += dt; const G = this.G, P = G.P; if (!this.on) return;
    P.busy = G.modal === 'note' || G.modal === 'pad' || G.modal === 'ask' || G.grace > 0 || G.state === 'dying' || G.state === 'end' || !!P.frozen;
    for (const p of this.pl.values()) {
      const vis = p.seen && p.lv === G.lvName, k = Math.min(1, dt * 11); p.pos.lerp(p.to, k); p.yaw += Math.atan2(Math.sin(p.tyaw - p.yaw), Math.cos(p.tyaw - p.yaw)) * k; p.noise = Math.max(0, p.noise - dt * 8 * (p.sp < .3 ? 1 : 0));
      const cp = Math.cos(p.pitch); p.dir.set(-Math.sin(p.yaw) * cp, Math.sin(p.pitch), -Math.cos(p.yaw) * cp); p.cam.set(p.pos.x, 1.62 - p.crouchK * .58, p.pos.z); p.head.set(p.pos.x, .5, p.pos.z);
      const o = p.av.obj, show = vis && !p.hidden && !(G.state === 'end'); o.visible = show; const lit = show && p.torch && !p.dead;
      p.l.intensity = lit ? 50 : 0; p.glow.visible = lit; p.tag.visible = show && p.pos.distanceTo(P.pos) > .8;
      if (!show) continue; o.position.copy(p.pos); o.rotation.y = p.yaw + Math.PI; p.l.position.copy(p.cam).addScaledVector(p.dir, .35); p.l.position.y -= .25; p.l.target.position.copy(p.cam).addScaledVector(p.dir, 6); p.tag.position.y = p.dead ? .8 : 2.02 - p.crouchK * .5;
      const a = p.av, mv = p.sp > .3;
      if (p.dead) { if (a.actName !== 'Death01') { a.play('Death01', .15, 1.2); a.act.setLoop(THREE.LoopOnce, 1); a.act.clampWhenFinished = true; } }
      else if (p.crouchK > .5) a.play(mv ? 'Crouch_Fwd_Loop' : 'Crouch_Idle_Loop', .2, 1); else a.play(!mv ? 'Idle_Torch_Loop' : p.sp > 3 ? 'Sprint_Loop' : 'Walk_Loop', .2, !mv ? 1 : p.sp > 3 ? .9 : 1.25);
      a.update(dt, null);
      p.stp = (p.stp || 0) + dt * p.sp; if (p.stp > (p.sp > 3 ? 1.05 : .78)) { p.stp = 0; if (p.crouchK < .5 && p.pos.distanceTo(P.pos) < 14) S.friendStep(p.pos.clone().setY(.1), p.sp > 3); }
    }
    // 일으키기: 곁에 2초
    const rv = this.revive; if (rv) { rv.t += dt; const far = Math.hypot(rv.p.pos.x - P.pos.x, rv.p.pos.z - P.pos.z) > 2.3; if (far || !rv.p.dead || P.dead || P.down || !this.pl.has(rv.p.id)) this.revive = null; else { G.say('일으키는 중' + '.'.repeat(1 + Math.floor(rv.t * 3) % 3), .3); if (rv.t > 2) { this.revive = null; rv.p.dead = false; this.ev('up', rv.p.id); if (rv.p.id === this.id) this.stand(); } } }
    if (P.down) { this.downT += dt; $('downN').textContent = this.mates().some(p => !p.dead) ? '친구가 곁에 와서 일으켜 줄 수 있어요' : '모두 쓰러졌다…'; }
    // 모두 쓰러지면 방장이 다시 시작시킨다
    if (this.host && P.down && this.downT > 2 && this.mates().every(p => p.dead || p.away)) { this.downT = -99; this.ev('respawn'); G.coopRespawn(); }
    this.net();
  }
}
