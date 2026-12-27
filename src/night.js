// 새벽까지 버티기: 자정부터 여섯 시까지 살아남는다. 한 시간마다 지도에 찍힌 순찰 시계를 찍고, 놓치면 하나가 더 깨어난다.
import * as THREE from 'three';
import {mats, box, cyl, mm} from './level.js';
import {S} from './audio.js';
import {CH, DIFF} from './book.js';
import {PRESET} from './chapters.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), $ = id => document.getElementById(id), R = Math.random;
const HOURS = 6, SEC = 25;
const PLAN = [['F4', ['long']], ['B1', ['nurse', 'long']], ['OR', ['surgeon', 'nurse']], ['CH', ['mourner', 'patient']], ['CR', ['crawler', 'long']]];
const COND = {none: '평범한 밤', bad: '손전등이 자꾸 깜빡인다', loud: '발소리가 크게 울린다', dark: '전기가 나갔다', fast: '그들의 걸음이 빨라졌다', far: '순찰 시계가 멀리 있다'};
// n번째 밤에 무엇이 달라지는지(1부터)
export function nightPlan(n) { const [lv, mon] = PLAN[(n - 1) % 5], c = [['none'], ['loud'], ['bad'], ['far'], ['dark']][(n - 1) % 5].slice(); if (n > 5) { if (c[0] === 'none') c.pop(); c.push('fast'); if (n > 10 && !c.includes('dark')) c.push('dark'); } return {lv, mon, c, k: n > 5 ? 1.12 + Math.floor((n - 6) / 5) * .08 : 1}; }

export class Night {
  constructor(G) { this.G = G; this.on = false; }
  menu(go) {
    const B = $('nightB'), best = this.G.book.d.night || 0; B.innerHTML = ''; $('nightR').textContent = best ? `최고 기록: ${best}번째 밤` : '아직 넘긴 밤이 없어요';
    for (let n = 1; n <= Math.max(5, best + 1); n++) { const p = nightPlan(n), ok = n <= best + 1, b = document.createElement('button'); b.className = 'card' + (ok ? '' : ' no'); b.disabled = !ok; b.innerHTML = '<i></i><b></b><span></span>'; b.children[0].textContent = n + '번째 밤'; b.children[1].textContent = CH.find(c => c.lv === p.lv).t; b.children[2].textContent = ok ? p.c.map(c => COND[c]).join(' · ') : '앞의 밤을 넘기면 열려요'; b.onclick = () => go(n); B.append(b); }
  }
  start(n) {
    const G = this.G, st = G.story, p = nightPlan(n); this.on = true; this.n = n; this.p = p; this.t = 0; this.h = -1; this.done = 1; this.over = 0; this.miss = 0; G.playT = 0; G.deaths = 0; G.D = {...DIFF[G.run.diff][1]}; G.D.sp *= p.k; $('night').classList.remove('hidden');
    G.fade(1, .01); st.hideAll(); G.ensure(p.lv); st.fired = {glimpse: 1, bath: 1, crawl: 1, phone: 1, drop: 1};
    G.flags = {...PRESET[p.lv], torch: 1}; const F = G.flags; for (const i of st.items) if (i.lv === p.lv) F[i.key] = 1;
    if (p.lv === 'OR') Object.assign(F, {o_cool: 1, o_ster: 1, o_out: 1, o_lamp: 0}); if (p.lv === 'CH') Object.assign(F, {c_chain: 1, c_tower: 1, c_bell: 0, c_altar: 0}); if (p.lv === 'CR') Object.assign(F, {s_door: 1, v0: 1, v1: 1});
    F.hintBell = F.hintMourn = F.hintCrawl = F.nurseHint = 0; for (const i of st.items) if (i.lv === p.lv) i.m.visible = false;
    G.inv = {torch: 1}; G.powerOn = 0; G.badTorch = p.c.includes('bad'); G.loud = p.c.includes('loud') ? 1.35 : 1; const L = G.LV[p.lv];
    for (const d of L.doors) { d.unlocked = d.lock !== 'jam' && d.lock !== 'exit' ? 1 : 0; d.want = 0; if (d.lock === 'iron') d.unlocked = 0; }
    if (p.c.includes('dark')) for (const f of L.fixtures) if (f.id !== 'altar') f.base *= .12;
    G.goto(p.lv, st.start0(p.lv)); G.P.hasTorch = G.P.torch = !G.run.dark; G.P.frozen = false; st.ch()?.sync(st);
    if (!this.post) { const M = mats(), g = this.post = new THREE.Group(); this.lamp = new THREE.MeshBasicMaterial({color: 0x30ff70}); const l = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), this.lamp); l.position.set(0, 1.62, .06); g.add(cyl(.025, 1.2, M.steel, 0, .6, 0), cyl(.16, .04, M.steel, 0, .02, 0, 16), box(.26, .34, .14, mm({color: 0x6a5a3c, roughness: .5, metalness: .3}), 0, 1.36, 0), l); const f = new THREE.Mesh(new THREE.CircleGeometry(.09, 20), new THREE.MeshBasicMaterial({color: 0x9a9478})); f.position.set(0, 1.42, .072); g.add(f, box(.008, .06, .004, M.dark, 0, 1.445, .076), box(.045, .008, .004, M.dark, .02, 1.42, .076)); G.scene.add(g); G.addInter({lv: 'any', nt: 1, p: this.pp = V(0, 1.4, 0), r: 2.2, label: () => '순찰 시계 찍기', on: () => this.on && !this.done && !this.over, use: () => st.ask('stamp') }); }
    this.post.visible = false; G.grace = 6; G.state = 'play'; for (const k of p.mon) this.wake(k, 13); this.hud();
    (async () => { await G.wait(.8); if (this.n !== n) return; G.fade(0, 2); G.say(`${n}번째 밤 — ${p.c.map(c => COND[c]).join(' · ')}`, 5); S.toll(V(G.P.pos.x + 20, 8, G.P.pos.z)); G.objective('새벽 6시까지 버텨라', 5); })();
  }
  wake(k, min) {
    const st = this.G.story, me = st.mons()[k]; if (st.guest || !me || me.on) return false; const p = st.farCell(min);
    if (k === 'long') st.startHunt(p, 'patrol'); else if (k === 'nurse') st.startNurse(p); else if (k === 'surgeon') st.startSurgeon(p); else if (k === 'crawler') st.startCrawler(p, 8);
    else if (k === 'mourner') { const s = []; for (let i = 0; i < 7; i++) { const q = st.farCell(6); s.push([q.x, q.z]); } st.startMourner(p, s); }
    else if (k === 'patient') { const c = this.G.needC('patient'); c.obj.position.copy(p); c.obj.visible = true; c.pose.headUp = .2; c.lookW = .7; st.angel = {on: true, path: [], pathT: 0, sq: 0, seenT: 0}; }
    return true;
  }
  extra() { const st = this.G.story, me = st.mons(), pool = ['long', 'nurse', 'patient', 'crawler', 'mourner'].filter(k => !me[k].on && !(k === 'patient' && this.G.lvName === 'CR')); return pool[Math.floor(R() * pool.length)]; }
  // 순찰 시계 자리: 걸어서 갈 수 있는 곳 가운데 적당히 먼 곳
  spot() { const G = this.G, st = G.story, L = G.lv, far = this.p.c.includes('far'), lo = far ? 16 : 9, hi = far ? 34 : 24; let best = null; for (let i = 0; i < 80; i++) { const p = st.farCell(lo * .6), n = st.bfs(G.P.pos, p)?.length || 0; if (!n || !this.clear(p)) continue; const wall = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => L.cell(p.x + a, p.z + b) === '#'); if (wall && n >= lo && n <= hi) return p; if (!best || Math.abs(n - lo - 4) < best[0]) best = [Math.abs(n - lo - 4), p]; } return best ? best[1] : V(L.def.spawn.x, 0, L.def.spawn.z); }
  clear(p) { const G = this.G; return G.free(p.x, p.z) && [[.7, 0], [-.7, 0], [0, .7], [0, -.7]].some(([a, b]) => G.free(p.x + a, p.z + b)); }
  put(x, z) { const L = this.G.lv, w = [[0, -1, 0], [0, 1, Math.PI], [-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]].find(([a, b]) => L.cell(x + a, z + b) === '#'); this.post.position.set(x, 0, z); this.post.rotation.y = w ? w[2] : 0; this.post.visible = true; this.pp.set(x, 1.4, z); this.at = [x, z]; }
  hour(h, x, z) { const G = this.G; this.h = h; this.done = 0; this.put(x, z); S.toll(V(G.P.pos.x + 25, 9, G.P.pos.z)); this.lamp.color.set(0xff5030); G.objective(`${h === 0 ? '자정' : h + '시'}: 순찰 시계를 찍어라 (지도에 표시)`, 5); }
  stamp() { if (this.done || !this.on || this.over) return; this.done = 1; this.stamped(); this.G.coop.ev('nst'); }
  stamped() { const G = this.G; this.done = 1; this.lamp.color.set(0x30ff70); S.ding(); G.P.noise = Math.max(G.P.noise, 7); G.objective('도장을 찍었다. 다음 종이 칠 때까지 버텨라', 4); }
  goals() { return this.done || !this.at ? [] : [{lv: this.p.lv, x: this.at[0], z: this.at[1]}]; }
  hud() { const h = Math.max(0, Math.min(HOURS, Math.floor(this.t / SEC))), m = Math.floor(this.t % SEC / SEC * 6) * 10, s = this.over === 1 ? '06:00' : `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; if (s !== this.hs) { this.hs = s; $('nightT').textContent = s; $('nightN').textContent = this.n + '번째 밤'; } }
  update(dt, playing) {
    if (!this.on || this.over) return; const G = this.G, st = G.story, co = G.coop; if (!playing && !(co.on && G.state !== 'end')) return; if (G.state !== 'play' && !co.on) return;
    this.t += dt; this.hud(); if (this.post.visible && !this.done) this.lamp.color.set(Math.sin(G.t * 7) > 0 ? 0xff5030 : 0x401008);
    if (st.guest) return;
    const h = Math.floor(this.t / SEC); if (h === this.h) return;
    if (!this.done) { this.miss++; const k = this.extra(); if (k && this.wake(k, 12)) { G.say('도장을 찍지 못했다. 하나가 더 깨어났다…', 4); co.ev('nmiss'); st.X.scream(V(G.P.pos.x + 14, 2, G.P.pos.z + 6), .7); } }
    if (h >= HOURS) { co.ev('nwin'); return this.win(); }
    const p = this.spot(); this.hour(h, p.x, p.z); co.ev('nh', [h, p.x, p.z, this.t]);
  }
  win() {
    const G = this.G, B = G.book; if (this.over) return; this.over = 1; this.hud(); G.story.hideAll(); this.post.visible = false; S.toll(V(G.P.pos.x + 12, 9, G.P.pos.z)); if (this.n > (B.d.night || 0)) { B.d.night = this.n; B.save(); } if (this.n >= 5) B.win('night');
    window.PV&&PV.play&&PV.play({ w: 1 }); G.P.frozen = true; G.say('종이 여섯 번 울렸다. 날이 밝는다.', 4);
    (async () => { await G.wait(2.6); G.fade(1, 1.6); await G.wait(1.7); G.state = 'end'; document.exitPointerLock?.(); $('nwT').textContent = `${this.n}번째 밤을 넘겼다`; $('nwS').textContent = `놓친 도장 ${this.miss}개 · 쓰러진 횟수 ${G.deaths}번 · 최고 기록 ${B.d.night}번째 밤`; $('nwNext').classList.toggle('hidden', G.coop.on && !G.coop.host); $('nightW').classList.remove('hidden'); })();
  }
  again(n) { const G = this.G, d = G.deaths; $('nightW').classList.add('hidden'); $('dead').classList.add('hidden'); G.P.dead = G.P.down = false; G.P.hidden = null; $('slats').classList.remove('on'); G.state = 'play'; for (const lv in G.LV) for (const f of G.LV[lv].fixtures) f.base = f.on || 0; this.start(n); if (n === this.last) G.deaths = d; this.last = n; G.lock(); }
  retry() { this.last = this.n; this.again(this.n); }
}
