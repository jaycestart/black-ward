// 조작: 키보드·마우스(화살표로도 시선), 터치(태블릿), 게임패드를 한 곳에 모은다
export const inp = {mx: 0, mz: 0, lx: 0, ly: 0, dx: 0, dy: 0, sprint: false, crouch: false, tCrouch: false, press: new Set(), keys: {}, touch: false, pad: false, sens: 1};
const K = inp.keys;
const fire = a => inp.press.add(a);
export const took = a => { const h = inp.press.has(a); inp.press.delete(a); return h; };
export function clearPress() { inp.press.clear(); }

export function bindInput(cv, isPlaying) {
  addEventListener('keydown', e => {
    if ((e.target.tagName === 'INPUT' && e.target.type !== 'range') || e.target.tagName === 'SELECT') return;
    if (inp.touch && !e.isComposing && e.key !== 'Unidentified') { inp.touch = false; document.body.classList.remove('touch'); }
    if (e.ctrlKey && e.code !== 'ControlLeft') return; const c = e.code; K[c] = true;
    if (/Arrow|Space|Tab/.test(c) && document.body.classList.contains('ingame')) e.preventDefault();
    if (e.repeat) return;
    if (c === 'KeyF') fire('torch'); if (c === 'KeyM' || c === 'Tab') { fire('map'); e.preventDefault?.(); } if (c === 'KeyE' || c === 'Space') fire('use'); if (c === 'Escape' || c === 'KeyP') fire('pause'); if (c === 'Enter') fire('ok');
    if (/^Digit\d$|^Numpad\d$/.test(c)) fire('n' + c.slice(-1)); if (c === 'Backspace') fire('back');
  });
  addEventListener('keyup', e => { K[e.code] = false; });
  addEventListener('blur', () => { for (const k in K) K[k] = false; });
  addEventListener('mousemove', e => { if (document.pointerLockElement === cv) { inp.dx += e.movementX; inp.dy += e.movementY; } });
  addEventListener('mousedown', e => { if (document.pointerLockElement === cv && e.button === 0) fire('use'); if (e.button === 2) fire('torch'); });
  addEventListener('contextmenu', e => e.preventDefault());
  for (const n of ['gesturestart', 'gesturechange', 'dblclick']) addEventListener(n, e => e.preventDefault(), {passive: false});
  addEventListener('touchmove', e => { if (e.touches.length > 1 && !e.target.closest?.('#tui')) e.preventDefault(); }, {passive: false});
  // ---- 터치 ----
  const tui = document.getElementById('tui'), joy = document.getElementById('joy'), knob = document.getElementById('knob');
  let jId = null, jx = 0, jy = 0, lId = null, lx = 0, ly = 0; const btn = {};
  addEventListener('touchstart', () => { if (!inp.touch) { inp.touch = true; document.body.classList.add('touch'); } }, {passive: true, capture: true});
  const hitBtn = t => { const el = document.elementFromPoint(t.clientX, t.clientY); return el && el.closest && el.closest('.tb'); }, R = 58;
  const rest = () => { jId = null; inp.tmx = inp.tmz = 0; inp.jrun = false; joy.classList.remove('on', 'run'); joy.style.left = joy.style.top = knob.style.transform = ''; };
  // 달리기 단추는 한 번 누르면 켜지고, 멈추거나 다시 누르면 꺼진다. 조이스틱을 테두리 밖으로 밀어도 달린다.
  const run = v => { inp.sprint = v; document.getElementById('tRun').classList.toggle('lit', v); };
  tui.addEventListener('touchstart', e => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      const b = hitBtn(t);
      if (b) { btn[t.identifier] = b.id; b.classList.add('on'); if (b.id === 'tRun') { run(!inp.sprint); if (inp.sprint && inp.tCrouch) { inp.tCrouch = false; document.getElementById('tCrouch').classList.remove('lit'); } } else if (b.id === 'tCrouch') { inp.tCrouch = !inp.tCrouch; b.classList.toggle('lit', inp.tCrouch); if (inp.tCrouch) run(false); } else fire({tTorch: 'torch', tUse: 'use', tPause: 'pause', tMap: 'map'}[b.id]); continue; }
      if (t.clientX < innerWidth * .45 && jId === null) { jId = t.identifier; jx = t.clientX; jy = t.clientY; joy.style.left = jx + 'px'; joy.style.top = jy + 'px'; joy.classList.add('on'); knob.style.transform = ''; }
      else if (lId === null) { lId = t.identifier; lx = t.clientX; ly = t.clientY; }
    }
  }, {passive: false});
  tui.addEventListener('touchmove', e => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === jId) { let dx = t.clientX - jx, dy = t.clientY - jy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } knob.style.transform = `translate(${dx}px,${dy}px)`; const m = Math.min(1, d / R), k = m < .15 ? 0 : (m - .15) / .85 / (Math.hypot(dx, dy) || 1); inp.tmx = dx * k; inp.tmz = -dy * k; inp.jrun = d > R * 1.4 && dy < 0; joy.classList.toggle('run', inp.jrun || inp.sprint); if (m < .15) run(false); }
      else if (t.identifier === lId) { inp.dx += (t.clientX - lx) * 2.4; inp.dy += (t.clientY - ly) * 2.2; lx = t.clientX; ly = t.clientY; }
    }
  }, {passive: false});
  const end = e => { for (const t of e.changedTouches) { const b = btn[t.identifier]; if (b) { delete btn[t.identifier]; document.getElementById(b).classList.remove('on'); continue; } if (t.identifier === jId) { rest(); run(false); } if (t.identifier === lId) lId = null; } };
  tui.addEventListener('touchend', end); tui.addEventListener('touchcancel', end);
  inp.release = () => { rest(); run(false); lId = null; for (const k in btn) { document.getElementById(btn[k]).classList.remove('on'); delete btn[k]; } };
  addEventListener('gamepadconnected', () => { inp.pad = true; document.body.classList.add('pad'); });
}

let prev = [];
const dz = v => { const a = Math.abs(v); return a < .18 ? 0 : Math.sign(v) * (a - .18) / .82; };
// 매 프레임: 여러 입력을 합쳐 이동·시선 값을 만든다
export function pollInput(dt) {
  let mx = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0), mz = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0);
  mx += inp.tmx || 0; mz += inp.tmz || 0;
  // 화살표: 시선
  const ar = 2.3; inp.dx += ((K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0)) * ar * dt * 400; inp.dy += ((K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0)) * ar * dt * 260;
  let padRun = false, padCrouch = false;
  if (inp.pad && navigator.getGamepads) {
    const gp = [...navigator.getGamepads()].find(g => g && g.connected);
    if (gp) {
      const B = i => { const b = gp.buttons[i]; return !!b && (b.pressed || b.value > .5); }, now = gp.buttons.map((_, i) => B(i)), hit = i => now[i] && !prev[i], ax = gp.axes;
      mx += dz(ax[0] || 0) + (B(15) ? 1 : 0) - (B(14) ? 1 : 0); mz += -dz(ax[1] || 0) + (B(12) ? 1 : 0) - (B(13) ? 1 : 0);
      inp.dx += dz(ax[2] || 0) * dt * 900; inp.dy += dz(ax[3] || 0) * dt * 600;
      padRun = B(7) || B(5) || B(10); padCrouch = B(6) || B(4);
      if (hit(3)) fire('torch'); if (hit(0) || hit(2)) fire('use'); if (hit(0)) fire('ok'); if (hit(9)) fire('pause'); if (hit(8)) fire('map'); if (hit(1)) fire('back');
      if (hit(12)) fire('up'); if (hit(13)) fire('down'); if (hit(14)) fire('left'); if (hit(15)) fire('right');
      prev = now;
    }
  }
  const m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; }
  inp.mx = mx; inp.mz = mz;
  inp.run = K.ShiftLeft || K.ShiftRight || inp.sprint || inp.jrun || padRun;
  inp.crouch = K.KeyC || K.ControlLeft || inp.tCrouch || padCrouch;
}
