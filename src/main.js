// 검은 병동 — 1인칭 공포. 엔진: 화면·플레이어·손전등·조명·상호작용·숨기·죽음·저장 지점
import {gpuWatch} from './gpuwatch.js';
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {loadLib, makeCreature} from './creatures.js';
import {buildLevel, mapF4, mapB1} from './level.js';
import {mapOR, mapCH, mapCR} from './level2.js';
import {torchCookie, TQ} from './tex.js';
import {Book, CH, ENDS, DIFF} from './book.js';
import {initAudio, listen, ambient, S, setVol, suspend} from './audio.js';
import {inp, bindInput, pollInput, took, clearPress} from './input.js';
import {Story} from './story.js';
import {Coop} from './coop.js';
import {Night} from './night.js';

const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const BW = window.BW = {};
const cv = $('cv'), ld = $('ld');
// 기기: 휴대폰·태블릿이면 화질을 알아서 낮춘다
const DEV = !/Windows NT/.test(navigator.userAgent) && matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches ? (Math.min(screen.width, screen.height) < 600 ? 'phone' : 'tablet') : 'pc';
const TIER = {low: {px: 6.2e5, max: 1.25, sh: 0, n: 3}, mid: {px: 1.1e6, max: 1.5, sh: 512, n: 4}, high: {px: 1.7e6, max: 1.5, sh: 1024, n: 5}};
if (DEV !== 'pc') TQ.n = 512;
const OPT = Object.assign({gam: DEV === 'pc' ? 1 : 1.15, vol: 1, sens: 1, qual: 'auto'}, JSON.parse(localStorage.getItem('bw_opt') || '{}'));

try {
  const R = new THREE.WebGLRenderer({canvas: cv, antialias: false, powerPreference: 'high-performance'});
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.55; R.info.autoReset = true;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.fog = new THREE.FogExp2(0x000000, .062);
  const cam = new THREE.PerspectiveCamera(72, 1, .05, 60); scene.add(cam);
  const hemi = new THREE.HemisphereLight(0x8090a0, 0x201810, .05); scene.add(hemi);
  // 손전등: 무늬가 있는 원뿔 빛, 그림자를 드리운다
  const torch = new THREE.SpotLight(0xfff0d8, 0, 22, .62, .5, 1.7); torch.map = torchCookie(); torch.castShadow = true; torch.shadow.mapSize.set(1024, 1024); torch.shadow.bias = -.0004; torch.shadow.normalBias = .02; torch.shadow.camera.near = .1; torch.shadow.camera.far = 22; scene.add(torch, torch.target);
  // 가까운 형광등·비상등에 돌려 쓰는 빛 5개(빛 개수가 바뀌면 셰이더를 다시 만들기 때문에 고정)
  const sun = new THREE.DirectionalLight(0x9fb4e0, 0); scene.add(sun, sun.target);
  const pool = [...Array(5)].map(() => { const l = new THREE.PointLight(0xdde8ff, 0, 9, 1.6); scene.add(l); return l; });
  // 화면 효과: 필름 잡음·비네트·색수차·공포 왜곡
  const post = new EffectComposer(R); post.addPass(new RenderPass(scene, cam));
  const fxp = new ShaderPass({uniforms: {tDiffuse: {value: null}, t: {value: 0}, fear: {value: 0}, red: {value: 0}, gam: {value: 1}, grain: {value: .05}, blackout: {value: 0}, hidden: {value: 0}},
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float t,fear,red,gam,grain,blackout,hidden;varying vec2 vUv;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 c=vUv-.5;float r=dot(c,c);vec2 uv=.5+c*(1.-.05*r-fear*.05*r+sin(t*31.)*fear*.002);
 float ca=.0015+fear*.007;vec3 col=vec3(texture2D(tDiffuse,uv+c*ca).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-c*ca).b);
 col=pow(max(col,0.),vec3(1./gam));float l=dot(col,vec3(.299,.587,.114));col=mix(vec3(l),col,.72-fear*.25);col*=mix(vec3(1.),vec3(1.4,.45,.4),red);
 col*=smoothstep(1.,.15,r*(1.7+fear*2.+hidden*3.));col*=1.-blackout;
 float n=h(vUv*1000.+fract(t*7.3)*91.)-.5;col+=n*grain*(.35+(1.-min(l*4.,1.))*.9);col=max(col,0.);gl_FragColor=vec4(col,1.);}`});
  post.addPass(fxp); post.addPass(new OutputPass());
  let tier = 'high', pr = 1; const size = () => { const T = TIER[tier]; pr = Math.min(devicePixelRatio, Math.sqrt(T.px / (innerWidth * innerHeight)), T.max) * (BW.q || 1); R.setPixelRatio(pr); R.setSize(innerWidth, innerHeight, false); post.setPixelRatio(pr); post.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  // 화질: 자동이면 기기에 맞춘다(휴대폰 낮음 · 태블릿 보통 · 컴퓨터 높음)
  const applyQual = () => { const t = TIER[OPT.qual] ? OPT.qual : {phone: 'low', tablet: 'mid', pc: 'high'}[DEV]; tier = t; const T = TIER[t]; if (torch.castShadow !== !!T.sh) torch.castShadow = !!T.sh; if (T.sh && torch.shadow.mapSize.x !== T.sh) { torch.shadow.mapSize.set(T.sh, T.sh); torch.shadow.map?.dispose(); torch.shadow.map = null; } pool.forEach((l, i) => { l.visible = i < T.n; }); BW.q = 1; BW.tier = t; size(); };
  applyQual(); addEventListener('resize', size); screen.orientation?.addEventListener?.('change', () => setTimeout(size, 150));

  ld.textContent = '괴물들을 깨우는 중…';
  await loadLib();
  ld.textContent = '병원을 짓는 중…';
  await new Promise(r => setTimeout(r, 30));
  const LV = {}, C = {}, MAPS = {F4: mapF4, B1: mapB1, OR: mapOR, CH: mapCH, CR: mapCR}, LVN = Object.keys(MAPS);
  const breathe = () => new Promise(r => setTimeout(r, 0));
  // 장과 괴물은 처음 쓸 때 만든다(시작이 빨라지고, 휴대폰의 메모리를 아낀다)
  const needC = k => { if (!C[k]) { C[k] = makeCreature(k); scene.add(C[k].obj); C[k].attachHair(scene); C[k].obj.visible = false; } return C[k]; };
  const buildLv = lv => { if (!LV[lv]) { LV[lv] = buildLevel(MAPS[lv]()); scene.add(LV[lv].root); LV[lv].root.visible = false; } return LV[lv]; };
  buildLv('F4'); await breathe(); buildLv('B1');
  for (const k of ['long', 'ceil', 'patient', 'nurse']) { ld.textContent = '괴물들을 깨우는 중… ' + (Object.keys(C).length + 1) + '/4'; await breathe(); needC(k); }

  // ---------- 게임 상태 ----------
  const P = {pos: V(), yaw: 0, pitch: 0, eye: 1.62, bob: 0, stam: 1, torch: false, hasTorch: false, hidden: null, vel: V(), noise: 0, dead: false, stepT: 0, crouchK: 0, shake: 0, lockLook: 0, cam: cam.position, down: false, busy: false};
  const G = BW.G = {scene, cam, P, C, LV, lv: null, t: 0, state: 'load', inv: {}, flags: {}, inter: [], LVN, needC, dev: DEV, run: {sel: 0, diff: 'easy', dark: 0, hid: 0}, D: DIFF.easy[1], fear: 0, red: 0, blackout: 0, deaths: 0, playT: 0, cp: null, light: {}, events: [], S, $, V, THREE, torch};
  const objEl = $('obj'), promptEl = $('prompt'), subEl = $('sub');
  let objT = 0, subT = 0;
  G.objective = (txt, d = 6) => { objEl.textContent = txt; objEl.style.opacity = 1; objT = d; G.curObj = txt; };
  G.say = (txt, d = 3.5) => { subEl.textContent = txt; subEl.style.opacity = 1; subT = d; };
  G.flash = (a = .8) => { const f = $('flash'); f.style.transition = 'none'; f.style.opacity = a; requestAnimationFrame(() => { f.style.transition = 'opacity .6s'; f.style.opacity = 0; }); };
  G.fade = (v, s = .8) => { const f = $('fade'); f.style.transition = `opacity ${s}s`; f.style.opacity = v; };
  G.wait = s => new Promise(r => G.events.push({t: G.t + s, r}));
  // 장을 준비한다: 짓고, 물건을 놓고, 셰이더까지 미리 만든다(화면이 까맣게 가려졌을 때 부른다)
  G.ensure = lv => { if (LV[lv]?.ready) return LV[lv]; const L = buildLv(lv); L.ready = 1; story.initLv(lv); const vis = Object.keys(LV).map(k => [LV[k].root, LV[k].root.visible]), cv0 = Object.keys(C).map(k => [C[k].obj, C[k].obj.visible]); for (const [r] of vis) r.visible = r === L.root; for (const k of story.cast(lv)) needC(k).obj.visible = true; const ti = torch.intensity; torch.intensity = 1; const hide = []; L.root.traverse(o => { if (o.frustumCulled && o.isMesh) { o.frustumCulled = false; hide.push(o); } }); post.render(); for (const o of hide) o.frustumCulled = true; torch.intensity = ti; for (const [r, v] of vis) r.visible = v; for (const k in C) C[k].obj.visible = false; for (const [o, v] of cv0) o.visible = v; return L; };
  G.setLevel = name => {
    if (!LV[name]?.ready && G.story) G.ensure(name);
    for (const k in LV) LV[k].root.visible = k === name; G.lv = LV[name]; const d = G.lv.def, fg = d.fog || [0, .062];
    hemi.color.set(d.amb); hemi.intensity = d.ambI * .2 * (G.run.dark ? 2.6 : 1) * (d.moon ? 1.6 : 1); G.lvName = name; scene.fog.color.set(fg[0]); scene.fog.density = fg[1]; scene.background.set(d.moon ? 0x070a11 : fg[0]); sun.intensity = 0; G.sunK = 0;
  };
  G.hemiSet = (c, k) => { hemi.color.set(c); hemi.intensity = k; };
  G.goto = (lv, p, yaw) => { G.setLevel(lv); G.placePlayer(p ? G.spot(p) : G.spot(G.lv.def.spawn), yaw ?? (lv === 'B1' ? Math.PI : G.lv.def.yaw)); };
  G.placePlayer = (p, yaw) => { P.pos.copy(p); P.yaw = yaw; P.pitch = 0; P.vel.set(0, 0, 0); };
  // 상호작용 목록: {lv, p, r, label(), use(), on()}
  G.addInter = o => { o.lv ||= G.lvName; G.inter.push(o); return o; };
  G.delInter = o => { G.inter = G.inter.filter(i => i !== o); };
  G.checkpoint = name => { if (G.night.on) return; if (G.coop.on ? 0 : G.lvName) book.chap(G.lvName); G.cp = {name, code: story.code, run: {...G.run}, lv: G.lvName, pos: P.pos.clone(), yaw: P.yaw, inv: JSON.parse(JSON.stringify(G.inv)), flags: JSON.parse(JSON.stringify(G.flags))}; if (G.coop.on) return; try { localStorage.setItem('bw_save', JSON.stringify({...G.cp, pos: G.cp.pos.toArray(), deaths: G.deaths, playT: G.playT})); } catch (e) {} };

  // ---------- 충돌 ----------
  const RAD = .26;
  const free = (x, z) => {
    const L = G.lv; for (let a = 0; a < 8; a++) { const px = x + Math.cos(a * .785) * RAD, pz = z + Math.sin(a * .785) * RAD; if (L.blocked(px, pz)) return false; }
    for (const s of L.solids) if (x > s.x0 - RAD && x < s.x1 + RAD && z > s.z0 - RAD && z < s.z1 + RAD) return false;
    return !(G.extraSolid && G.extraSolid(x, z));
  };
  G.free = free;
  const book = G.book = new Book(G);

  // ---------- 멈춤·메뉴 ----------
  const show = (id, on = true) => $(id).classList.toggle('hidden', !on);
  const lockPointer = () => { if (!inp.touch && cv.requestPointerLock) try { const r = cv.requestPointerLock({unadjustedMovement: true}); r && r.catch && r.catch(() => { try { cv.requestPointerLock()?.catch?.(() => {}); } catch (e) {} }); } catch (e) {} };
  G.lock = lockPointer;
  const applyOpt = () => { fxp.uniforms.gam.value = OPT.gam * 1.22; setVol(OPT.vol); inp.sens = OPT.sens; for (const [a, b] of [['gam', 'gam2'], ['vol', 'vol2']]) { $(a).value = OPT[a]; $(b).value = OPT[a]; } $('sens').value = $('sens2').value = OPT.sens; $('qual').value = $('qual2').value = OPT.qual; localStorage.setItem('bw_opt', JSON.stringify(OPT)); };
  for (const id of ['gam', 'gam2', 'vol', 'vol2', 'sens', 'sens2']) $(id).oninput = e => { OPT[id.replace('2', '')] = +e.target.value; applyOpt(); };
  for (const id of ['qual', 'qual2']) $(id).onchange = e => { OPT.qual = e.target.value; applyOpt(); applyQual(); };
  applyOpt();
  const pause = on => {
    if (G.coop.on) { if (on && !G.modal && G.state === 'play') { G.modal = 'pause'; show('pause'); document.exitPointerLock?.(); $('inv').textContent = '같이 하는 중에는 멈춰도 시간이 흘러요'; } else if (!on && G.modal === 'pause') { G.modal = null; show('pause', false); lockPointer(); } return; } if (on && G.state !== 'play') return; G.state = on ? 'pause' : 'play'; show('pause', on); suspend(on); if (on) { document.exitPointerLock?.(); $('inv').textContent = invText(); } else lockPointer(); };
  const invText = () => { const it = story.bag(); return (G.curObj ? '목표: ' + G.curObj : '') + (it.length ? '  ·  가진 것: ' + it.join(', ') : ''); };
  G.pause = pause;
  $('pbook').onclick = () => { show('pause', false); book.open('pause'); };
  $('bookX').onclick = () => { if (!$('bookV').classList.contains('hidden')) return show('bookV', false); show('book', false); show(book.back); };
  $('quit').onclick = () => { if (G.coop.on) return $('leave').click(); location.reload(); };
  $('resume').onclick = () => pause(false);
  $('restart').onclick = () => { show('pause', false); suspend(false); G.respawn(); };
  $('retry').onclick = () => { show('dead', false); if (G.night.on) return G.night.retry(); G.respawn(); };
  $('nwNext').onclick = () => { const n = G.night.n + 1; if (G.coop.on) G.coop.ev('nagain', n); G.night.again(n); };
  $('nwEnd').onclick = () => { if (G.coop.on) return $('leave').click(); location.reload(); };
  $('giveup').onclick = () => location.reload();
  $('again').onclick = () => location.reload();
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && G.state === 'play' && !inp.touch && !G.modal) pause(true); });
  cv.addEventListener('click', () => { if (G.state === 'play' && !document.pointerLockElement && !G.modal) lockPointer(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !G.coop.on) pause(true); });

  // ---------- 쪽지·자물쇠 화면 ----------
  G.modal = null;
  // ---------- 지도 ----------
  const wideX = (L, x, y) => { let n = 0; for (let r = 0; r < L.GH; r++) if (L.g[r][x] !== '#' && L.g[r][x] !== undefined) n++; return n; };
  const roomLabels = L => {
    const out = [], g = L.g;
    const wide = y => { if (!g[y]) return 99; let n = 0; for (let c = 0; c < g[y].length; c++) if (g[y][c] !== '#') n++; return n; };
    for (const d of L.def.doors) { if (d.dir !== 'z') continue; const s = wide(d.y - 2) < wide(d.y + 2) ? -1 : 1;
      let n = 0, y = d.y + s; while (g[y] && g[y][d.x] !== '#' && g[y][d.x] !== 'D' && n < 40) { n++; y += s; }
      out.push({t: d.name, x: d.x + .5, z: d.y + s * (n / 2) + .5, lock: d.lock}); }
    if (L.def.labels) { for (const d of L.def.doors) if (d.dir === 'x' && !/계단식|통로|구름/.test(d.name)) { const s = L.cell(d.x + 2.5, d.y + .5) !== '#' && wideX(L, d.x + 2, d.y) > wideX(L, d.x - 2, d.y) ? -1 : 1; out.push({t: d.name, x: d.x + .5 + s * 4.2, z: d.y + .5, lock: d.lock}); } const nm = new Set(L.def.labels.map(l => l.t)); return out.filter(o => !nm.has(o.t)).concat(L.def.labels); }
    if (L.def.name === 'F4') out.push({t: '간호사실', x: 38, z: 6}, {t: '엘리베이터(멈춤)', x: 4.6, z: 12.5});
    else out.push({t: '화물 엘리베이터', x: 23.5, z: 28});
    return out;
  };
  G.drawMap = () => {
    const L = G.lv, g = L.g, GW = g[0].length, GH = g.length, cv = $('mapC'), k = Math.min(innerWidth * .94 / GW, (innerHeight - (innerHeight < 480 ? 74 : 120)) / GH);
    const dpr = Math.min(2, devicePixelRatio || 1); cv.width = GW * k * dpr; cv.height = GH * k * dpr; cv.style.width = GW * k + 'px'; cv.style.height = GH * k + 'px';
    const x = cv.getContext('2d'); x.setTransform(dpr * k, 0, 0, dpr * k, 0, 0); x.clearRect(0, 0, GW, GH);
    for (let z = 0; z < GH; z++) for (let c = 0; c < GW; c++) { const v = g[z][c]; if (v === '#') continue; x.fillStyle = v === 'E' ? '#3a3a30' : v === 'H' ? '#26331f' : v === 'P' || v === 'F' ? '#3d3a34' : L.def.out?.(c, z) ? '#22272e' : '#2b2a27'; x.fillRect(c, z, 1.02, 1.02); }
    // 벽 테두리
    x.strokeStyle = '#8c8577'; x.lineWidth = .12; x.beginPath();
    const open = (c, z) => g[z] && g[z][c] !== undefined && g[z][c] !== '#';
    for (let z = 0; z < GH; z++) for (let c = 0; c < GW; c++) if (open(c, z)) { if (!open(c, z - 1)) { x.moveTo(c, z); x.lineTo(c + 1, z); } if (!open(c, z + 1)) { x.moveTo(c, z + 1); x.lineTo(c + 1, z + 1); } if (!open(c - 1, z)) { x.moveTo(c, z); x.lineTo(c, z + 1); } if (!open(c + 1, z)) { x.moveTo(c + 1, z); x.lineTo(c + 1, z + 1); } }
    x.stroke();
    for (const d of L.doors) { const locked = d.lock && !d.unlocked; x.fillStyle = locked ? '#b8362c' : '#9a7a4a'; x.fillRect(d.cx - .5, d.cz - .5, 1, 1); }
    for (const h of L.hides || []) { x.fillStyle = '#4c6a7a'; x.fillRect(h.x - .3, h.z - .3, .6, .6); }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = Math.max(.9, 10.5 / k) + 'px "Malgun Gothic", sans-serif';
    for (const r of roomLabels(L)) { x.fillStyle = r.lock ? '#d77a6e' : '#cfc6ae'; const tx = r.t + (r.lock === 'code' ? ' 🔢' : r.lock === 'key' ? ' 🔑' : ''), hw = x.measureText(tx).width / 2 + .3; x.fillText(tx, Math.min(GW - hw, Math.max(hw, r.x)), r.z); }
    // 목표
    const pulse = .7 + Math.sin(performance.now() / 180) * .3;
    if (G.D.goal || G.night.on) for (const q of G.night.on ? G.night.goals() : story.goals()) if (q.lv === G.lvName) { x.strokeStyle = `rgba(255,70,50,${pulse})`; x.lineWidth = .22; x.beginPath(); x.arc(q.x, q.z, .9, 0, 7); x.stroke(); x.fillStyle = '#ff4a36'; x.beginPath(); x.arc(q.x, q.z, .3, 0, 7); x.fill(); }
    // 친구
    for (const p of G.coop.mates()) { x.save(); x.translate(p.pos.x, p.pos.z); x.rotate(-p.yaw + Math.PI); x.fillStyle = p.dead ? '#777' : ['#e0685c', '#6aa2e8', '#74c884', '#e0bc58'][p.id]; x.beginPath(); x.moveTo(0, .75); x.lineTo(.45, -.45); x.lineTo(0, -.2); x.lineTo(-.45, -.45); x.closePath(); x.fill(); x.restore(); x.fillText(G.coop.names[p.id] || '', p.pos.x, p.pos.z - 1.2); }
    // 나
    x.save(); x.translate(P.pos.x, P.pos.z); x.rotate(-P.yaw + Math.PI); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, .75); x.lineTo(.45, -.45); x.lineTo(0, -.2); x.lineTo(-.45, -.45); x.closePath(); x.fill(); x.restore();
    $('mapT').textContent = CH.find(c => c.lv === G.lvName).t + '  ·  ' + (G.curObj || '');
  };
  G.openMap = () => { if (G.modal || G.state !== 'play') return; G.modal = 'map'; show('map'); document.exitPointerLock?.(); S.pickup(); G.drawMap(); };
  G.closeMap = () => { if (G.modal !== 'map') return; show('map', false); G.modal = null; lockPointer(); };
  $('map').onclick = () => G.closeMap();
  $('pmap').onclick = () => { pause(false); setTimeout(() => G.openMap(), 50); };
  G.note = txt => new Promise(res => { G.modal = 'note'; $('noteT').textContent = txt; show('note'); document.exitPointerLock?.(); S.pickup(); const close = () => { show('note', false); G.modal = null; $('note').onclick = null; lockPointer(); res(); }; G.closeModal = close; $('note').onclick = close; });
  // 고르기 창: 무엇을 놓을지, 어떻게 할지 묻는다. 닫으면 null
  G.choose = (title, opts, body = '') => new Promise(res => {
    G.modal = 'ask'; $('askT').textContent = title; $('askN').textContent = body; const B = $('askB'); B.innerHTML = ''; show('ask'); document.exitPointerLock?.(); let sel = 0; const T0 = performance.now();
    const done = v => { show('ask', false); G.modal = null; lockPointer(); res(v); }, paint = () => [...B.children].forEach((b, i) => b.classList.toggle('sel', i === sel && !inp.touch));
    for (const [v, t] of opts) { const b = document.createElement('button'); b.textContent = t; b.onclick = e => { e.stopPropagation(); if (performance.now() - T0 < 250) return; S.beep(0); done(v); }; B.append(b); } const c = document.createElement('button'); c.textContent = '그만두기'; c.className = 'dimb'; c.onclick = () => done(null); B.append(c);
    G.askKey = a => { const n = B.children.length; if (/^n\d$/.test(a) && opts[+a[1] - 1]) return done(opts[+a[1] - 1][0]); if (a === 'up' || a === 'left') sel = (sel + n - 1) % n; else if (a === 'down' || a === 'right') sel = (sel + 1) % n; else if (a === 'ok' || a === 'use') return B.children[sel].onclick({stopPropagation() {}}); else if (a === 'pause' || a === 'back') return done(null); paint(); }; paint();
  });
  $('padX').onclick = () => G.padKey('pause');
  $('ask').onclick = e => e.stopPropagation();
  G.keypad = code => new Promise(res => {
    G.modal = 'pad'; let s = ''; const D = $('padD'), K = $('padK'); show('pad'); document.exitPointerLock?.(); K.innerHTML = '';
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '←', '0', '✓']; let sel = 0;
    const draw = () => { D.textContent = (s + '____').slice(0, 4); [...K.children].forEach((d, i) => d.classList.toggle('sel', i === sel && inp.pad)); };
    const done = ok => { show('pad', false); G.modal = null; lockPointer(); res(ok); };
    const press = k => { if (k === '←') { s = s.slice(0, -1); S.beep(0); } else if (k === '✓') { if (s === code) { S.beep(1); setTimeout(() => S.beep(1), 120); done(true); } else { S.deny(); s = ''; D.style.color = '#f22'; setTimeout(() => D.style.color = '', 300); } } else if (s.length < 4) { s += k; S.beep(0); if (s.length === 4) setTimeout(() => press('✓'), 250); } draw(); };
    keys.forEach(k => { const d = document.createElement('div'); d.textContent = k; d.onclick = e => { e.stopPropagation(); press(k); }; K.append(d); });
    G.padKey = a => { if (/^n\d$/.test(a)) press(a[1]); else if (a === 'back') { if (s) press('←'); else done(false); } else if (a === 'pause') done(false); else if (a === 'up') sel = (sel + 9) % 12; else if (a === 'down') sel = (sel + 3) % 12; else if (a === 'left') sel = (sel + 11) % 12; else if (a === 'right') sel = (sel + 1) % 12; else if (a === 'ok') press(keys[sel]); draw(); };
    draw();
  });

  // ---------- 숨기(사물함) ----------
  G.hide = h => { P.hidden = h; h.open = 1; G.run.hid++; S.locker(V(h.x, 1, h.z)); setTimeout(() => { h.open = 0; S.locker(V(h.x, 1, h.z), 1); }, 450); $('slats').classList.add('on'); P.hidePos = P.pos.clone(); };
  G.unhide = () => { const h = P.hidden; if (!h) return; h.open = 1; S.locker(V(h.x, 1, h.z)); setTimeout(() => { h.open = 0; }, 600); P.hidden = null; $('slats').classList.remove('on'); const f = V(Math.sin(h.r), 0, Math.cos(h.r)); P.pos.set(h.x + f.x * .75, 0, h.z + f.z * .75); P.yaw = h.r + Math.PI; };

  // ---------- 죽음 ----------
  G.kill = async (who, how) => {
    if (P.dead || G.state !== 'play' || story.ended || story.going) return; if (G.modal === 'map') G.closeMap(); else if (G.modal === 'pause') pause(false); if (G.coop.on) story.clearPeek(); const tok = G.killTok = {}; P.dead = true; G.deaths++; if (P.hidden) { P.hidden = null; $('slats').classList.remove('on'); }
    G.state = 'dying'; const c = needC(who);
    // 괴물을 눈앞에 세우고 얼굴을 들이민다
    const fw = V(Math.sin(P.yaw + Math.PI), 0, Math.cos(P.yaw + Math.PI));
    if (how === 'front') { /* 이미 앞에 있다 */ }
    const back = V(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); // 플레이어가 보는 방향
    let d = {crawler: 1.4, mourner: 1.1, surgeon: .95}[who] || .7; while (d > .35 && G.lv.blocked(P.pos.x + back.x * d, P.pos.z + back.z * d)) d -= .05;
    c.obj.visible = true; c.obj.position.set(P.pos.x + back.x * d, 0, P.pos.z + back.z * d); c.obj.rotation.y = Math.atan2(-back.x, -back.z);
    G.jumpT = 0; G.jumpWho = who; c.lookW = 1; c.play(who === 'long' ? 'Punch_Cross' : who === 'crawler' ? 'Idle_Loop' : who === 'mourner' ? 'Idle_Loop' : 'Zombie_Scratch', .05, 1.4); c.pose.kneel = 0; c.pose.reach = who === 'crawler' ? 1 : who === 'mourner' ? .25 : 0; c.pose.saw = who === 'surgeon' ? 1 : 0; if (who === 'crawler') { c.obj.position.y = .35; c.gaitV = 0; } c.pose.headUp = who === 'patient' ? .8 : .2; c.pose.lean = who === 'long' ? .75 : 0; G.jumpBack = back.clone();
    S.sting(1.2); S.scream(c.obj.position.clone().setY(1.6), 1.6); P.shake = 1.2; G.flash(.25);
    await G.wait(1.5); if (G.killTok !== tok) return; G.fade(1, .08); await G.wait(.6); if (G.killTok !== tok) return; c.obj.visible = false; c.pose.lean = c.pose.reach = c.pose.saw = 0; c.obj.position.y = 0; c.lookW = 0; if (G.coop.on) { G.coop.fall(); G.fade(0, .8); return; } G.state = 'dead'; $('deadT').textContent = story.tip(who); show('giveup', G.night.on); show('dead'); document.exitPointerLock?.();
  };
  G.respawn = async () => {
    const cp = G.cp; G.fade(1, .01); if (cp.code && cp.code !== story.code) story.setCode(cp.code); P.dead = false; P.hidden = null; $('slats').classList.remove('on'); G.inv = JSON.parse(JSON.stringify(cp.inv)); G.flags = JSON.parse(JSON.stringify(cp.flags));
    G.setLevel(cp.lv); G.placePlayer(cp.pos, cp.yaw); story.restore(cp.name); G.grace = G.D.grace; G.state = 'play'; lockPointer(); await G.wait(.3); G.fade(0, 1.2);
  };
  // ---------- 같이 하기 ----------
  G.spot = p => { if (!G.coop.on) return p; const id = G.coop.id; for (let r = 0; r < 12; r++) { const a = id * 1.57 + r * .6, d = .5 + (r % 3) * .3, q = V(p.x + Math.cos(a) * d, 0, p.z + Math.sin(a) * d); if (free(q.x, q.z)) return q; } return p; };
  G.coopAwake = () => { G.killTok = null; if (G.state === 'dying') G.state = 'play'; if (G.jumpWho && P.dead && !P.down) C[G.jumpWho].obj.visible = false; P.dead = P.down = false; if (P.hidden) G.unhide(); show('downed', false); };
  G.beginCoop = (lv, night, late) => { G.fade(1, .01); P.name = ''; G.state = 'play'; initAudio(); lockPointer(); touchFull(); if (late) { G.fade(1, .01); G.inv = {torch: 1}; G.flags = {torch: 1}; P.hasTorch = P.torch = true; return; } if (night) return G.night.start(night); if (lv && lv !== 'F4') return story.startAt(lv); story.begin(); G.placePlayer(G.spot(LV.F4.def.spawn), LV.F4.def.yaw); P.pitch = -.3; };
  // 모두 쓰러졌을 때: 진행은 그대로 두고 안전한 자리에서 함께 일어난다
  G.coopRespawn = async () => {
    G.fade(1, .01); G.coopAwake(); if (G.night.on) return G.night.retry(); if (!/F4|B1/.test(G.lvName)) { G.goto(G.lvName, story.safe()); story.restore('co'); G.grace = 5; G.state = 'play'; await G.wait(.4); G.fade(0, 1.2); return; } const F = G.flags; G.inv = {torch: 1, key: F.key ? 1 : 0, fuse: story.fuses()};
    let p = G.lv.def.spawn, yaw = G.lvName === 'F4' ? G.lv.def.yaw : Math.PI; if (G.lvName === 'F4' && F.key) p = V(28.5, 0, 17.5); if (G.lvName === 'B1' && F.power) p = V(story.gen.position.x, 0, story.gen.position.z + 1.6);
    G.placePlayer(G.spot(p), yaw); story.restore('co'); G.grace = 5; G.state = 'play'; await G.wait(.4); G.fade(0, 1.2);
  };
  // 결말. 처음부터 끝까지 한 판만 점수(v)를 보내고, 장 고르기로 시작한 판은 깬 것(w)만 보낸다
  G.win = async (end = 'a') => {
    if (G.state === 'end') return; G.state = 'end'; const full = !G.run.sel; window.PV&&PV.play&&PV.play(full ? { w: 1, v: Math.min(10000, Math.max(100, Math.round(10000 - G.playT * 4 - G.deaths * 300))) } : { w: 1 });
    document.exitPointerLock?.(); const m = Math.floor(G.playT / 60), sec = Math.floor(G.playT % 60), B = book, R0 = G.run; B.end(end); if (R0.dark) B.win('dark'); if (R0.diff === 'hard') B.win('hard');
    if (full && !G.coop.on) { if (!G.deaths) B.win('nodown'); if (R0.dark) B.win('darkall'); if (!R0.hid) B.win('nohide'); if (G.playT < 2100) B.win('fast'); }
    $('endH').textContent = ENDS[end][0]; $('endT').textContent = ENDS[end][1]; $('endS').textContent = `걸린 시간 ${m}분 ${sec}초 · 쓰러진 횟수 ${G.deaths}번 · 이름표 ${B.count('t')}/10 · 결말 ${B.count('e')}/3`; if (!G.coop.on) localStorage.removeItem('bw_save'); show('end');
  };

  G.coop = new Coop(G); const story = new Story(G); G.story = story; G.night = new Night(G);

  // ---------- 매 프레임 ----------
  const fwd = V(), tq = new THREE.Vector3(), tmp = V(), torchAim = V(0, 0, -1);
  let stepAcc = 0, heartT = 0, useOn = -1; const uiUse = v => { if (v !== useOn) { useOn = v; $('tUse').classList.toggle('hot', !!v); } };
  G.key = k => inp.touch ? {F: '손전등 단추', E: '쓰기 단추', C: '숙이기 단추', M: '지도 단추'}[k] : inp.pad ? {F: 'Y 단추', E: 'A 단추', C: 'LT 단추', M: 'Select 단추'}[k] : k + ' 키';
  // 휴대폰: 시작할 때 전체 화면·가로로 돌린다(안 되면 그냥 둔다)
  const touchFull = () => { if (DEV === 'pc' || !inp.touch) return; try { const e = document.documentElement, r = e.requestFullscreen?.({navigationUI: 'hide'}); r?.then?.(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); } catch (e) {} };
  let inG = false;
  const step = dt => {
    G.t += dt; pollInput(dt);
    for (const e of [...G.events]) if (G.t >= e.t) { G.events.splice(G.events.indexOf(e), 1); e.r(); }
    if (G.modal) { for (const a of ['n0', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9', 'back', 'pause', 'up', 'down', 'left', 'right', 'ok', 'use', 'map']) if (took(a)) { if (G.modal === 'pause') { if (a === 'pause') pause(false); } else if (G.modal === 'map') { if (/use|pause|ok|back|map/.test(a)) G.closeMap(); } else if (G.modal === 'pad') G.padKey(a); else if (G.modal === 'ask') G.askKey(a); else if (G.modal === 'note' && /use|pause|ok|back/.test(a)) G.closeModal(); } }
    if (took('pause') && !G.modal) { if (G.state === 'play') pause(true); else if (G.state === 'pause') pause(false); }
    const playing = G.state === 'play' && !G.modal;
    if (playing && G.grace > 0) G.grace -= dt;
    if (playing && took('map')) G.openMap();
    if (G.modal === 'map') G.drawMap();
    if (G.state === 'play') G.playT += dt; if (G.run.dark) P.hasTorch = P.torch = false;
    // 시선
    const sens = .0022 * inp.sens;
    if (playing && P.lockLook <= 0) { P.yaw -= inp.dx * sens; P.pitch = THREE.MathUtils.clamp(P.pitch - inp.dy * sens, -1.35, 1.35); }
    inp.dx = inp.dy = 0; P.lockLook -= dt;
    // 이동
    let speed = 0;
    if (playing && !P.hidden && !P.frozen && !P.down) {
      const crouch = inp.crouch; P.crouchK += ((crouch ? 1 : 0) - P.crouchK) * Math.min(1, dt * 8);
      const moving = Math.abs(inp.mx) + Math.abs(inp.mz) > .05, run = inp.run && moving && !crouch && P.stam > .02 && inp.mz > -.2;
      P.stam = THREE.MathUtils.clamp(P.stam + (run ? -dt / 12 : dt / 3.5), 0, 1); if (P.stam < .02) P.tired = 1.5; if (P.tired > 0) P.tired -= dt;
      const wade = story.wade(P.pos.x, P.pos.z); speed = (crouch ? 1.3 : run && !(P.tired > 0) ? 4.2 : 2.3) * (wade ? .62 : 1);
      const s = Math.sin(P.yaw), c = Math.cos(P.yaw), wx = (-s * inp.mz + c * inp.mx) * speed, wz = (-c * inp.mz - s * inp.mx) * speed;
      P.vel.x += (wx - P.vel.x) * Math.min(1, dt * 10); P.vel.z += (wz - P.vel.z) * Math.min(1, dt * 10);
      const nx = P.pos.x + P.vel.x * dt, nz = P.pos.z + P.vel.z * dt;
      if (free(nx, P.pos.z)) P.pos.x = nx; else P.vel.x = 0;
      if (free(P.pos.x, nz)) P.pos.z = nz; else P.vel.z = 0;
      const hs = Math.hypot(P.vel.x, P.vel.z); P.running = run && hs > 2.6;
      if (hs > .3) { P.bob += dt * hs * 2.3; stepAcc += dt * hs; if (stepAcc > (P.running ? 1.05 : .78)) { stepAcc = 0; wade ? S.slosh() : S.step(P.running, crouch, G.lvName === 'B1' || G.lvName === 'CR', G.lv.def.out?.(Math.floor(P.pos.x), Math.floor(P.pos.z))); } }
      P.noise = (hs < .3 ? 0 : crouch ? 1.5 : P.running ? 13 : 5.5) * (wade ? 1.4 : 1) * (G.loud || 1); P.spd = hs;
      $('stam').style.opacity = P.stam < .98 ? 1 : 0; $('stam').firstChild.style.width = P.stam * 100 + '%';
    } else { P.noise = 0; P.spd = 0; P.vel.multiplyScalar(.8); }
    if (playing && !P.down && took('torch') && P.hasTorch) { P.torch = !P.torch; S.flick(); }
    // 카메라
    const eye = P.down ? .32 : P.hidden ? 1.55 : 1.62 - P.crouchK * .58;
    const bobY = Math.sin(P.bob * 2) * .035 * (P.running ? 1.6 : 1), bobX = Math.cos(P.bob) * .025;
    P.shake = Math.max(0, P.shake - dt * 1.2); const sh = P.shake * P.shake * .06;
    if (G.state !== 'dying') {
      if (P.hidden) { const h = P.hidden, f = V(Math.sin(h.r), 0, Math.cos(h.r)); cam.position.set(h.x + f.x * .1, eye, h.z + f.z * .1); }
      else cam.position.set(P.pos.x + Math.cos(P.yaw) * bobX, eye + bobY, P.pos.z - Math.sin(P.yaw) * bobX);
      cam.rotation.set(P.pitch + (Math.random() - .5) * sh, P.yaw + (Math.random() - .5) * sh, Math.sin(P.bob) * .006 + (P.down ? .5 : 0), 'YXZ');
    } else {
      // 잡혔을 때: 괴물 얼굴로 시선이 끌려간다
      G.jumpT += dt; const c = C[G.jumpWho]; c.bones.Head.getWorldPosition(tmp); cam.position.set(P.pos.x, G.jumpWho === 'crawler' ? Math.max(.75, 1.5 - G.jumpT * 2.4) : 1.5, P.pos.z);
      const m = new THREE.Matrix4().lookAt(cam.position, tmp, V(0, 1, 0)); const q = new THREE.Quaternion().setFromRotationMatrix(m); cam.quaternion.slerp(q, Math.min(1, dt * 14));
      cam.rotateZ((Math.random() - .5) * sh * 2); cam.rotateX((Math.random() - .5) * sh);
      c.look = cam.position.clone(); if (G.jumpT < .35 && G.jumpBack) c.obj.position.addScaledVector(G.jumpBack, -dt * .6);
    }
    if (G.state === 'load') { cam.position.set(8.5 + Math.sin(G.t * .05) * 1.2, 1.5 + Math.sin(G.t * .6) * .015, 12.5 + Math.sin(G.t * .11) * .25); cam.lookAt(30, 1.25 + Math.sin(G.t * .23) * .05, 12.5); } // 첫 화면 뒤로 복도가 보인다
    cam.getWorldDirection(fwd);
    // 손전등: 살짝 늦게 따라오며 흔들린다
    torchAim.lerp(fwd, Math.min(1, dt * 11)).normalize();
    if (G.badTorch && Math.random() < dt * .12) G.torchFlicker = .5 + Math.random();
    const flick = G.torchFlicker > 0 ? (Math.random() < .5 ? .05 : 1) : 1; if (G.torchFlicker > 0) G.torchFlicker -= dt;
    const face = G.state === 'dying' && /crawler|mourner|surgeon/.test(G.jumpWho); if (face) torchAim.copy(tmp).sub(cam.position).normalize(); // 새 괴물은 얼굴이 어둠에 묻히지 않게 비춘다
    torch.intensity = face ? 11 * (Math.random() < .12 ? .3 : 1) : G.state === 'load' ? 150 * flick : P.torch && !P.hidden ? 85 * flick * (G.torchDim ?? 1) : 0;
    torch.decay = {OR: 1.4, CH: 1.1, CR: 1.1}[G.lvName] || 1.7; // 넓은 곳에서는 빛이 더 멀리 닿는다
    torch.position.copy(cam.position).add(tq.set(.16, -.18, 0).applyQuaternion(cam.quaternion));
    torch.target.position.copy(cam.position).addScaledVector(torchAim, 6);
    // 조명 배정: 켜진 등 중 가까운 것 5개
    const L = G.lv; let best = null;
    if (L) {
      for (const f of L.fixtures) {
        f.t += dt; let k = f.base;
        if (f.free && f.fl && k > 0) k *= 1 - f.fl * .5 + Math.sin(f.t * 11) * Math.sin(f.t * 17.3 + 2) * f.fl * .5; else if (f.fl && k > 0) { const n = Math.sin(f.t * 13) * Math.sin(f.t * 7.3 + 1) ; if (n > 1 - f.fl * .9) k *= Math.random() < .5 ? .05 : .6; if (Math.random() < f.fl * .01) f.dead = .1 + Math.random() * .4; }
        if (f.dead > 0) { f.dead -= dt; k = 0; }
        if (G.blackout > 0 && !f.keep) k = 0;
        f.cur = k; if (f.tube) f.tube.material.emissiveIntensity = k * 3.2; if (f.redM) f.redM.material.color.setRGB(f.red * (G.blackout > 0 ? 0 : 1) * (G.powerOn ? 0 : 1) + .02, 0, 0);
        f.d2 = ((f.x - P.pos.x) ** 2 + (f.z - P.pos.z) ** 2) * (f.id === 'lamp' ? .3 : 1);
      }
      const lit = L.fixtures.filter(f => (f.cur > .01 || (f.red && !G.powerOn && G.blackout <= 0)) && f.d2 < 400).sort((a, b) => a.d2 - b.d2);
      pool.forEach((l, i) => { const f = lit[i]; if (!f) { l.intensity = 0; return; } l.position.set(f.x, f.y || L.hgt(f.x | 0, f.z | 0) - .25, f.z); if (f.cur > .01) { l.color.set(f.col || 0xdfe8ff); l.intensity = f.cur * (f.int || 9); l.distance = f.dist || 10; } else { l.color.set(0xff2a14); l.intensity = f.red * 4; l.distance = 7; } });
      best = lit.find(f => f.cur > .01 && f.tube);
      // 달빛: 바깥에 있을 때만 서서히 든다
      if (L.def.moon) { const o = L.def.out(Math.floor(P.pos.x), Math.floor(P.pos.z)) ? 1 : 0; G.sunK += (o - G.sunK) * Math.min(1, dt * 2.5); sun.intensity = (G.dawn ? 1.6 : 1.15) * G.sunK; sun.position.set(P.pos.x + 9, 16, P.pos.z - 14); sun.target.position.copy(P.pos); if (L.snowT) { L.snowT.value = G.t; L.snowC.value.copy(P.pos); L.snow.visible = G.sunK > .02 || P.pos.x > 28; } }
      L.update(dt, G.t);
    }
    // 이야기·괴물
    if ((G.state === 'play' || G.state === 'dying') ) story.update(dt, playing);
    G.night.update(dt, playing); for (const k in C) if (C[k].obj.visible) C[k].update(dt, cam.position);
    G.coop.update(dt);
    // 상호작용
    let pick = null;
    if (playing && !P.down) {
      if (P.hidden) { promptEl.innerHTML = `<b>${inp.touch ? '' : inp.pad ? 'A' : 'E'}</b>나가기`; uiUse(1); promptEl.style.opacity = 1; if (took('use')) G.unhide(); }
      else {
        let bs = .5;
        for (const o of G.inter) { if ((o.lv !== G.lvName && o.lv !== 'any') || (G.night.on && !o.nt && !o.co) || (o.on && !o.on())) continue; tmp.copy(o.p).sub(cam.position); const d = tmp.length(); if (d > (o.r || 1.9)) continue; const a = tmp.normalize().dot(fwd); const sc = (1 - a) + d * .05; if (a > (d < 1.1 ? .55 : .78) && sc < bs && L.los(cam.position, o.p.clone().addScaledVector(tmp, -.6))) { bs = sc; pick = o; } }
        if (pick) { promptEl.innerHTML = `<b>${inp.touch ? '' : inp.pad ? 'A' : 'E'}</b>${pick.label()}`; promptEl.style.opacity = 1; uiUse(1); if (took('use')) pick.use(); } else { promptEl.style.opacity = 0; uiUse(0); took('use'); }
      }
    } else { promptEl.style.opacity = 0; uiUse(0); }
    clearPress();
    // 소리: 듣는 자리, 배경, 심장
    listen(cam.position, fwd);
    const tension = G.tension || 0;
    ambient({tension, silence: G.silence > 0, buzz: best && Math.sqrt(best.d2) < 9 ? {x: best.x, z: best.z, k: best.cur} : null}); if (G.silence > 0) G.silence -= dt;
    heartT -= dt; if (tension > .35 && heartT < 0 && G.state === 'play') { S.heart(Math.min(1, tension)); heartT = 1.15 - tension * .6; }
    // 화면
    G.fear += ((tension * .8 + (G.state === 'dying' ? 1 : 0)) - G.fear) * Math.min(1, dt * 3);
    const u = fxp.uniforms; u.t.value = G.t; u.fear.value = G.fear; u.red.value = G.red; G.red = Math.max(0, G.red - dt * .8); u.grain.value = .02 + G.fear * .04; u.blackout.value = G.blackout > 0 && G.blackoutFull ? 1 : 0; u.hidden.value = P.hidden ? 1 : 0; if (G.blackout > 0) G.blackout -= dt;
    objT -= dt; if (objT < 0) objEl.style.opacity = 0; subT -= dt; if (subT < 0) subEl.style.opacity = 0;
    BW.ms = dt * 1000; const ig = (G.state === 'play' || G.state === 'dying') && !G.modal; if (ig !== inG) { inG = ig; document.body.classList.toggle('ingame', ig); if (!ig) inp.release(); }
  };
  const draw = () => post.render();
  // 그래픽이 버거우면 화면 해상도를 낮춘다
  const GW = gpuWatch(() => R.getContext()); GW.q = () => BW.q || 1;
  let acc = 0, n = 0, last = performance.now();
  const loop = now => { requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (BW.hold) return; step(Math.min(raw, .05)); GW.begin(); draw(); GW.end();
    if (raw < .25) { acc += raw; n++; if (n >= 60) { const ms = acc / n * 1000; BW.fps = 1000 / ms; acc = n = 0; if ((BW.q || 1) > .72 && ms > 24 && GW.heavy(ms)) { BW.q = (BW.q || 1) * .9; size(); } else if ((BW.q || 1) < 1 && GW.room(ms, 1.11)) { BW.q = Math.min(1, (BW.q || 1) * 1.05); size(); } } } };
  // 창을 가려도 같이 하는 동안에는 세상이 멈추지 않게 한다
  const tick = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], {type: 'text/javascript'}))); let hidT = 0;
  tick.onmessage = () => { const now = performance.now(); if (G.coop.on && document.hidden && !BW.hold) { step(Math.min(.1, (now - hidT) / 1000 || .05)); last = now; } hidT = now; };
  Object.assign(BW, {G, step, draw, R, scene, cam, C, LV, inp, story, post, fxp});

  // ---------- 시작 ----------
  bindInput(cv);
  G.setLevel('F4'); G.placePlayer(LV.F4.def.spawn, LV.F4.def.yaw); G.ready0 = 1; LV.F4.ready = LV.B1.ready = 1; story.init();
  // 셰이더를 미리 만들어 둔다(처음 괴물이 보일 때 멈칫하지 않게)
  for (const k in C) C[k].obj.visible = true; for (const k in LV) LV[k].root.visible = true; torch.intensity = 1; R.compile(scene, cam); draw();
  for (const k in C) C[k].obj.visible = false; G.setLevel('F4'); torch.intensity = 0;
  show('load', false); BW.ready = true; requestAnimationFrame(loop);
  let save = null; try { save = JSON.parse(localStorage.getItem('bw_save') || 'null'); if (save && !MAPS[save.lv]) save = null; } catch (e) {}
  if (save) { show('cont'); $('cont').textContent = '이어하기 · ' + CH.find(c => c.lv === save.lv).t; }
  const setRun = (sel, r) => { G.run = r ? {sel: 0, diff: 'easy', dark: 0, hid: 0, ...r} : {sel, diff: book.d.diff, dark: book.d.dark ? 1 : 0, hid: 0}; G.D = DIFF[G.run.diff][1]; }; G.setRun = setRun;
  const enter = () => { G.fade(1, .01); initAudio(); for (const k of ['title', 'chap', 'nightP']) show(k, false); G.state = 'play'; lockPointer(); touchFull(); };
  const begin = s => { enter(); if (s) { setRun(0, s.run); G.cp = {...s, pos: V(...s.pos)}; G.deaths = s.deaths || 0; G.playT = s.playT || 0; G.respawn(); } else { setRun(0); story.begin(); } };
  $('warnOk').onclick = () => { initAudio(); show('warn', false); show('title'); G.fade(0, 2.5); };
  $('start').onclick = () => begin(null);
  $('cont').onclick = () => begin(save);
  // 난이도·조건 고르기(첫 화면과 장 고르기에 같은 것이 있다)
  const drawOpts = () => { for (const box of document.querySelectorAll('.diff')) { box.innerHTML = ''; for (const k in DIFF) { const b = document.createElement('button'); b.textContent = DIFF[k][0]; b.className = book.d.diff === k ? 'sel' : ''; b.onclick = () => { book.d.diff = k; book.save(); S.beep(0); drawOpts(); }; box.append(b); } } for (const b of document.querySelectorAll('.darkT')) { b.textContent = '손전등 없이: ' + (book.d.dark ? '켬' : '끔'); b.classList.toggle('sel', !!book.d.dark); b.onclick = () => { book.d.dark = !book.d.dark; book.save(); S.beep(0); drawOpts(); }; } };
  drawOpts(); const sub = (id, f) => { show('title', false); show(id); f && f(); };
  const drawChap = () => { drawOpts(); const B = $('chapB'); B.innerHTML = ''; for (const c of CH) { const on = book.d.c[c.lv], b = document.createElement('button'); b.className = 'card' + (on ? '' : ' no'); b.disabled = !on; b.innerHTML = '<i></i><b></b><span></span>'; b.children[0].textContent = c.n; b.children[1].textContent = on ? c.t : '잠김'; b.children[2].textContent = on ? c.d : '앞 장을 지나면 열려요'; b.onclick = () => { enter(); setRun(c.lv === 'F4' ? 0 : 1); c.lv === 'F4' ? story.begin() : story.startAt(c.lv); }; B.append(b); } };
  $('coopBtn').addEventListener('click', drawOpts);
  $('chapBtn').onclick = () => sub('chap', drawChap); $('optBtn').onclick = () => sub('opts'); $('bookBtn').onclick = () => { show('title', false); book.open('title'); };
  const nightOn = !!book.d.a.clear; if (!nightOn) { $('nightBtn').classList.add('no'); $('nightBtn').textContent = '새벽까지 버티기\n깨면 열려요'; }
  $('nightBtn').onclick = () => { if (!nightOn) return S.deny(); sub('nightP', () => G.night.menu(n => { enter(); setRun(1); G.night.start(n); })); };
  for (const b of document.querySelectorAll('.back')) b.onclick = () => { show(b.closest('.scr').id, false); show('title'); drawOpts(); };
  // 컨트롤러·키보드로 메뉴 누르기
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.code !== 'Enter' && e.code !== 'Space') return; if (!$('warn').classList.contains('hidden')) $('warnOk').click(); else if (!$('title').classList.contains('hidden')) { if (document.activeElement?.tagName !== 'BUTTON') (save ? $('cont') : $('start')).click(); } else if (!$('dead').classList.contains('hidden')) $('retry').click(); });
  setInterval(() => { if (!inp.pad) return; const gp = [...navigator.getGamepads()].find(g => g && g.connected); if (!gp || !gp.buttons[0]?.pressed) return; if (!$('warn').classList.contains('hidden')) $('warnOk').click(); else if (!$('title').classList.contains('hidden')) $('start').click(); else if (!$('dead').classList.contains('hidden')) $('retry').click(); else if (!$('pause').classList.contains('hidden')) $('resume').click(); else if (!$('end').classList.contains('hidden')) $('again').click(); else if (!$('book').classList.contains('hidden')) $('bookX').click(); }, 200);
} catch (e) { ld.textContent = '불러오지 못했어요: ' + e.message; console.error(e); BW.ready = true; BW.err = e; }
