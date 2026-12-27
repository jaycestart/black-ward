// 소리는 모두 그 자리에서 합성한다(녹음 파일 없음). 괴물 소리는 3D 위치를 가진다.
let ctx = null, master, dry, wet, conv, noise, comp, amb = null, muted = false;
export const A = {on: false, vol: 1};
const rnd = Math.random;

export function initAudio() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = .9 * A.vol; master.connect(comp);
  dry = ctx.createGain(); dry.connect(master);
  // 병원 복도의 울림: 길게 꼬리를 끄는 잔향
  conv = ctx.createConvolver(); const L = ctx.sampleRate * 3.2, ir = ctx.createBuffer(2, L, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < L; i++) { const t = i / L; d[i] = (rnd() * 2 - 1) * Math.pow(1 - t, 3.2) * (t < .01 ? t / .01 : 1); } }
  conv.buffer = ir; wet = ctx.createGain(); wet.gain.value = .5; conv.connect(wet); wet.connect(master);
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  A.on = true; startAmb();
}
export const audioTime = () => ctx ? ctx.currentTime : 0;
export function setVol(v) { A.vol = v; if (master) master.gain.value = .9 * v; }
export function suspend(on) { if (!ctx) return; on ? ctx.suspend() : ctx.resume(); }

// 듣는 사람(카메라)의 자리와 방향
export function listen(p, f) {
  if (!ctx) return; const L = ctx.listener, t = ctx.currentTime;
  if (L.positionX) { L.positionX.setTargetAtTime(p.x, t, .02); L.positionY.setTargetAtTime(p.y, t, .02); L.positionZ.setTargetAtTime(p.z, t, .02); L.forwardX.setTargetAtTime(f.x, t, .02); L.forwardY.setTargetAtTime(f.y, t, .02); L.forwardZ.setTargetAtTime(f.z, t, .02); L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
  else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
}
// 소리가 나갈 길: pos 가 있으면 3D, 없으면 머릿속
function out(pos, rev = .6, ref = 1.6) {
  const g = ctx.createGain();
  if (pos) { const p = ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1.4; p.maxDistance = 60; if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y, pos.z); g.connect(p); p.connect(dry); const s = ctx.createGain(); s.gain.value = rev; p.connect(s); s.connect(conv); g.panner = p; }
  else { g.connect(dry); const s = ctx.createGain(); s.gain.value = rev * .5; g.connect(s); s.connect(conv); }
  return g;
}
function nz(t0, dur, dest, f = 1000, q = 1, type = 'bandpass', gain = 1, a = .005) {
  const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + a); g.gain.exponentialRampToValueAtTime(.0005, t0 + dur);
  s.connect(fl); fl.connect(g); g.connect(dest); s.start(t0, rnd() * 1.5); s.stop(t0 + dur + .05); return {s, fl, g};
}
function osc(t0, dur, dest, f, type = 'sine', gain = 1, f2 = null, a = .005) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + a); g.gain.exponentialRampToValueAtTime(.0005, t0 + dur); o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + .05); return {o, g};
}
const dist = (k = 40) => { const w = ctx.createWaveShaper(), n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / n * 2 - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); } w.curve = c; return w; };
const ok = () => ctx && ctx.state === 'running' && !muted;

// ---------- 배경 ----------
function startAmb() {
  const t = ctx.currentTime, g = ctx.createGain(); g.gain.value = 0; g.connect(master); g.gain.setTargetAtTime(.5, t, 3);
  // 낮게 웅웅거리는 건물 소리 + 공기
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180; lp.connect(g);
  for (const f of [41, 43.7, 61.5]) { const o = ctx.createOscillator(); o.frequency.value = f; const og = ctx.createGain(); og.gain.value = f > 60 ? .08 : .25; o.connect(og); og.connect(lp); o.start(); }
  const ns = ctx.createBufferSource(); ns.buffer = noise; ns.loop = true; const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 300; nf.Q.value = .4; const ng = ctx.createGain(); ng.gain.value = .05; ns.connect(nf); nf.connect(ng); ng.connect(g); ns.start();
  const lfo = ctx.createOscillator(); lfo.frequency.value = .05; const lg = ctx.createGain(); lg.gain.value = 120; lfo.connect(lg); lg.connect(nf.frequency); lfo.start();
  // 형광등 지직거림(가장 가까운 켜진 등 자리로 옮긴다)
  const bz = ctx.createOscillator(); bz.type = 'sawtooth'; bz.frequency.value = 120; const bf = ctx.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 2400; bf.Q.value = 2; const bg = ctx.createGain(); bg.gain.value = 0; bz.connect(bf); bf.connect(bg); const bp = out({x: 0, y: 2.7, z: 0}, .2, 1); bg.connect(bp); bz.start();
  // 긴장감: 괴물이 가까우면 올라오는 불협화음
  const tg = ctx.createGain(); tg.gain.value = 0; tg.connect(master); const tf = ctx.createBiquadFilter(); tf.type = 'lowpass'; tf.frequency.value = 400; tf.connect(tg);
  for (const f of [55, 58.3, 82.4, 87.3, 116.5]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = (rnd() - .5) * 20; const og = ctx.createGain(); og.gain.value = .06; o.connect(og); og.connect(tf); o.start(); }
  amb = {g, bg, bp, tg, tf, ng};
}
export function ambient(o) {
  if (!amb) return; const t = ctx.currentTime;
  amb.g.gain.setTargetAtTime(o.silence ? .05 : .5, t, o.silence ? .08 : 1.5);
  amb.tg.gain.setTargetAtTime(Math.min(.55, o.tension * .55), t, .6); amb.tf.frequency.setTargetAtTime(300 + o.tension * 2500, t, .6);
  if (o.buzz) { const p = amb.bp.panner; p.positionX.value = o.buzz.x; p.positionZ.value = o.buzz.z; amb.bg.gain.setTargetAtTime(o.buzz.k * .05, t, .02); } else amb.bg.gain.setTargetAtTime(0, t, .1);
}

// ---------- 효과음 ----------
export const S = {
  step(run, crouch, surf, snow) { if (!ok()) return; const t = ctx.currentTime, d = out(null, snow ? .05 : .25), v = crouch ? .12 : run ? .6 : .32; if (snow) { for (let i = 0; i < 4; i++) nz(t + i * .03, .07, d, 2600 + rnd() * 2200, 1.5, 'bandpass', v * .7, .008); return; } nz(t, .09, d, surf ? 700 : 1400, 1.2, 'bandpass', v); osc(t, .08, d, 90, 'sine', v * .6, 50); },
  friendStep(p, run) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .3); nz(t, .09, d, 1100, 1.2, 'bandpass', run ? .55 : .3); osc(t, .08, d, 90, 'sine', run ? .3 : .18, 50); },
  monStep(p, heavy = 1) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .8); osc(t, .25, d, 70, 'sine', 1.2 * heavy, 38); nz(t, .14, d, 700, 1.5, 'bandpass', .9 * heavy); if (rnd() < .35) nz(t + .05, .5, d, 3500, 6, 'bandpass', .25, .1); },
  drag(p) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .7), n = nz(t, 1.1, d, 2600, 9, 'bandpass', .35, .3); n.fl.frequency.linearRampToValueAtTime(3800, t + 1); },
  growl(p, dur = 1.6, k = 1) {
    if (!ok()) return; const t = ctx.currentTime, d = out(p, .8), ws = dist(30); ws.connect(d);
    for (const [f, q] of [[480, 6], [1100, 8], [2400, 10]]) { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; bp.connect(ws);
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(62 * k, t); o.frequency.linearRampToValueAtTime(48 * k + rnd() * 20, t + dur); const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .2); g.gain.linearRampToValueAtTime(0, t + dur); const am = ctx.createOscillator(); am.frequency.value = 11 + rnd() * 8; const ag = ctx.createGain(); ag.gain.value = .3; am.connect(ag); ag.connect(g.gain); o.connect(g); g.connect(bp); o.start(t); am.start(t); o.stop(t + dur + .1); am.stop(t + dur + .1); }
    nz(t, dur, d, 900, 2, 'bandpass', .25, .3);
  },
  breath(p, k = 1) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .5); const a = nz(t, 1.2, d, 500, 3, 'bandpass', .3 * k, .5); a.fl.frequency.linearRampToValueAtTime(800, t + 1.1); nz(t + 1.3, 1.4, d, 420, 3, 'bandpass', .22 * k, .3); },
  scream(p, len = 1.4) {
    if (!ok()) return; const t = ctx.currentTime, d = out(p, .6, 3), ws = dist(60), hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 300; ws.connect(hp); hp.connect(d);
    for (let i = 0; i < 5; i++) { const f = 380 + i * 170 + rnd() * 60, o = osc(t, len, ws, f, 'sawtooth', .22, f * (1.6 + rnd() * .5), .04); const v = ctx.createOscillator(); v.frequency.value = 7 + rnd() * 6; const vg = ctx.createGain(); vg.gain.value = f * .04; v.connect(vg); vg.connect(o.o.frequency); v.start(t); v.stop(t + len); }
    nz(t, len * .9, d, 3000, .7, 'bandpass', .9, .02);
  },
  // 깜짝 놀랄 때의 굉음: 불협화음이 확 치솟고 낮은 쿵 소리
  sting(k = 1) {
    if (!ok()) return; const t = ctx.currentTime, d = out(null, .9), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(6000, t + .15); lp.frequency.exponentialRampToValueAtTime(800, t + 2); lp.connect(d);
    for (const f of [110, 116.5, 123.5, 164.8, 174.6, 233, 246.9, 329.6]) osc(t, 2.6, lp, f * (1 + (rnd() - .5) * .01), 'sawtooth', .16 * k, null, .015);
    osc(t, 1.6, d, 52, 'sine', 1.4 * k, 30, .005); nz(t, .9, d, 1800, .5, 'bandpass', .9 * k, .003);
  },
  thud(p) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .9); osc(t, .5, d, 60, 'sine', 1.2, 35); nz(t, .25, d, 400, 1, 'lowpass', .8); },
  slam(p) { if (!ok()) return; const t = ctx.currentTime, d = out(p, 1); osc(t, .6, d, 75, 'sine', 1.5, 40); nz(t, .4, d, 900, .8, 'lowpass', 1.2, .002); nz(t + .02, .3, d, 3000, 3, 'bandpass', .3); },
  creak(p, k = 1) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .6), dur = .6 + rnd() * .6; const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(90 + rnd() * 40, t); o.frequency.linearRampToValueAtTime(160 + rnd() * 120, t + dur); const j = ctx.createOscillator(); j.type = 'square'; j.frequency.value = 23 + rnd() * 20; const jg = ctx.createGain(); jg.gain.value = 40; j.connect(jg); jg.connect(o.frequency); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 4; const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.4 * k, t + .05); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(bp); bp.connect(g); g.connect(d); o.start(t); j.start(t); o.stop(t + dur); j.stop(t + dur); },
  squeak(p) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .6); const o = osc(t, .35, d, 1500, 'sine', .25, 1900, .03); const v = ctx.createOscillator(); v.frequency.value = 30; const vg = ctx.createGain(); vg.gain.value = 200; v.connect(vg); vg.connect(o.o.frequency); v.start(t); v.stop(t + .4); },
  clicks(p, n = 8) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .5); for (let i = 0; i < n; i++) nz(t + i * (.04 + rnd() * .08), .03, d, 2500 + rnd() * 3000, 4, 'bandpass', .5 + rnd() * .4, .001); },
  whisper(p, dur = 2.5) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .7, 1); for (let k = 0; k < 3; k++) { const n = nz(t + k * .1, dur, d, 1200, 8, 'bandpass', .22, .3); for (let i = 0; i < 10; i++) n.fl.frequency.setValueAtTime(700 + rnd() * 2400, t + i * dur / 10); } },
  pickup() { if (!ok()) return; const t = ctx.currentTime, d = out(null, .3); osc(t, .12, d, 900, 'triangle', .25); osc(t + .07, .2, d, 1350, 'triangle', .2); },
  beep(hi) { if (!ok()) return; const t = ctx.currentTime, d = out(null, .2); osc(t, .09, d, hi ? 1400 : 950, 'square', .08); },
  deny() { if (!ok()) return; const t = ctx.currentTime, d = out(null, .2); osc(t, .3, d, 180, 'square', .12); osc(t, .3, d, 190, 'square', .1); },
  rattle(p) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .5); for (let i = 0; i < 4; i++) nz(t + i * .07, .06, d, 2200, 3, 'bandpass', .5, .002); osc(t, .3, d, 110, 'sine', .4, 80); },
  locker(p, close) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .5); nz(t, .3, d, close ? 1500 : 2500, 5, 'bandpass', .5); osc(t, .3, d, close ? 140 : 200, 'square', .06, close ? 90 : 300); if (close) osc(t + .25, .2, d, 80, 'sine', .7, 50); },
  heart(k) { if (!ok()) return; const t = ctx.currentTime, d = out(null, .1); osc(t, .18, d, 55, 'sine', .9 * k, 38); osc(t + .22, .2, d, 50, 'sine', .7 * k, 35); },
  motor(on) { if (!ok()) return; const t = ctx.currentTime, d = out(null, .5), o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(on ? 20 : 60, t); o.frequency.exponentialRampToValueAtTime(on ? 58 : 18, t + 3); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400; const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.4, t + .5); g.gain.linearRampToValueAtTime(on ? .15 : 0, t + 4); o.connect(lp); lp.connect(g); g.connect(d); o.start(t); if (!on) o.stop(t + 4.2); else { o.stop(t + 12); g.gain.linearRampToValueAtTime(0, t + 12); } nz(t, 1.2, d, 600, 1, 'lowpass', .6); },
  alarm(dur = 8) { if (!ok()) return; const t = ctx.currentTime, d = out(null, .8); for (let i = 0; i < dur * 2; i++) osc(t + i * .5, .45, d, i % 2 ? 720 : 960, 'square', .06, null, .01); },
  ding() { if (!ok()) return; const t = ctx.currentTime, d = out(null, .8); osc(t, 2, d, 1318, 'sine', .3); osc(t + .4, 2.4, d, 1046, 'sine', .3); },
  hum(dur = 9) { if (!ok()) return; const t = ctx.currentTime, d = out(null, .3); const o = osc(t, dur, d, 70, 'sawtooth', .12, 75, 1); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; o.g.disconnect(); o.g.connect(lp); lp.connect(d); },
  knock(p, n = 3) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .9); for (let i = 0; i < n; i++) { osc(t + i * .32, .2, d, 110, 'sine', .9, 70); nz(t + i * .32, .08, d, 700, 2, 'bandpass', .6); } },
  glass(p) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .9); for (let i = 0; i < 14; i++) osc(t + rnd() * .3, .3 + rnd() * .6, d, 2000 + rnd() * 5000, 'sine', .08); nz(t, .5, d, 5000, 1, 'highpass', .6); },
  ring(p) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .6); for (let i = 0; i < 2; i++) for (let k = 0; k < 16; k++) osc(t + i * .55 + k * .025, .022, d, k % 2 ? 980 : 1180, 'square', .07); },
  // ---- 새 장의 소리 ----
  slosh() { if (!ok()) return; const t = ctx.currentTime, d = out(null, .5), n = nz(t, .45, d, 500, 1.2, 'bandpass', .5, .08); n.fl.frequency.linearRampToValueAtTime(1300, t + .4); },
  sloshAt(p) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .7), n = nz(t, .6, d, 400, 1.2, 'bandpass', .8, .1); n.fl.frequency.linearRampToValueAtTime(1100, t + .5); },
  callbell(p) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .8, 3); for (let i = 0; i < 6; i++) { osc(t + i * .9, .35, d, 880, 'triangle', .5); osc(t + i * .9 + .36, .45, d, 698, 'triangle', .5); } },
  cry(p, k = 1) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .9, 2.2), bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1050; bp.Q.value = 2.2; bp.connect(d); const n = 3 + (rnd() * 2 | 0); for (let i = 0; i < n; i++) { const a = t + i * .42 + rnd() * .08, f = 520 - i * 38 + rnd() * 40, o = osc(a, .38, bp, f * 1.12, 'sawtooth', .34 * k, f * .82, .05), v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 6.5; vg.gain.value = 16; v.connect(vg); vg.connect(o.o.frequency); v.start(a); v.stop(a + .45); } nz(t + n * .42 + .15, .7, d, 1500, 2, 'bandpass', .16 * k, .4); },
  toll(p) { if (!ok()) return; const t = ctx.currentTime, d = out(p || null, 1, 8); for (const [m, g, l] of [[1, .55, 6], [2.01, .3, 4.5], [2.4, .24, 4], [3.02, .16, 3], [4.2, .1, 2], [.5, .45, 7]]) osc(t, l, d, 146 * m, 'sine', g, null, .004); nz(t, .08, d, 2600, 1, 'bandpass', .5, .001); },
  pipe(i, len = 2.6) { if (!ok()) return; const t = ctx.currentTime, d = out(null, 1.4); for (const k of i) for (const h of [1, 2, 3, 4]) osc(t, len, d, 110 * Math.pow(2, k / 12) * h, 'sine', .11 / h, null, .12); },
  hiss(p) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .6, 2), n = nz(t, 1.1, d, 5200, .8, 'bandpass', 1, .03); n.fl.frequency.linearRampToValueAtTime(2600, t + 1); osc(t, .7, d, 640, 'sawtooth', .12, 260, .03); },
  scuff(p, k = 1) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .6); nz(t, .2, d, 900, 1.5, 'bandpass', .7 * k, .03); osc(t, .1, d, 95, 'sine', .5 * k, 50); },
  scrape(p) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .9, 2), n = nz(t, 1.3, d, 3600, 14, 'bandpass', .9, .12); n.fl.frequency.linearRampToValueAtTime(5200, t + .6); n.fl.frequency.linearRampToValueAtTime(3000, t + 1.25); const m = nz(t, 1.2, d, 7400, 20, 'bandpass', .4, .1); m.fl.frequency.linearRampToValueAtTime(8800, t + 1); },
  ignite(p) { if (!ok()) return; const t = ctx.currentTime, d = out(p || null, .5), n = nz(t, .9, d, 400, .7, 'bandpass', .9, .06); n.fl.frequency.linearRampToValueAtTime(1600, t + .3); nz(t, .12, d, 5000, 2, 'bandpass', .4, .004); },
  grind(p, dur = 2.4) { if (!ok()) return; const t = ctx.currentTime, d = out(p || null, .9, 2); nz(t, dur, d, 220, 1.2, 'bandpass', 1.4, .2); nz(t, dur, d, 900, 4, 'bandpass', .35, .3); osc(t, dur, d, 48, 'sawtooth', .22, 42, .2); },
  drain(p) { if (!ok()) return; const t = ctx.currentTime, d = out(p || null, .9, 3), n = nz(t, 5, d, 700, 1, 'bandpass', .8, .6); n.fl.frequency.linearRampToValueAtTime(260, t + 4.8); for (let i = 0; i < 18; i++) osc(t + 1 + rnd() * 3.6, .12, d, 200 + rnd() * 260, 'sine', .25, 480); },
  wind() { if (!ok()) return; const t = ctx.currentTime, d = out(null, .7), n = nz(t, 3, d, 380, 2.5, 'bandpass', .9, .7); n.fl.frequency.linearRampToValueAtTime(900, t + 1.2); n.fl.frequency.linearRampToValueAtTime(320, t + 2.9); },
  flat() { if (!ok()) return; const t = ctx.currentTime, d = out(null, .6), o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.09, t); g.gain.setValueAtTime(.09, t + 3.4); g.gain.linearRampToValueAtTime(0, t + 4.6); o.connect(g); g.connect(d); o.start(t); o.stop(t + 4.7); },
  peep(p) { if (!ok()) return; const t = ctx.currentTime, d = out(p, .4); osc(t, .1, d, 880, 'sine', .16); },
  flick() { if (!ok()) return; const t = ctx.currentTime, d = out(null, .1); nz(t, .03, d, 4000, 2, 'bandpass', .2, .001); },
};
