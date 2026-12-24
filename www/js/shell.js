// =====================================================================
// THE SHELL — everything every screen shares:
//   Xbox / PlayStation controller, keyboard + mouse, touch · button prompts that match what's in your hands
//   PAUSE menu · OPTIONS (volumes, rumble, screen shake, bigger touch buttons) · TROPHY CASE
// A controller is turned into the same keys the keyboard sends, so every screen and game understands it.
// =====================================================================
window.DDTShell = (() => {
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const APPSHELL = /app\.html$/.test(location.pathname);
  const PAGE = /arcade\//.test(location.pathname) ? 'arcade' : /story\//.test(location.pathname) ? 'story' : /play\.html/.test(location.pathname) ? 'hub' : 'title';
  const ROOT = PAGE === 'arcade' || PAGE === 'story' ? '../' : '';

  // ---------- options ----------
  const DEF = { music: 1, sfx: 1, vib: 1, shake: 1, traffic: 1 };
  let O = Object.assign({}, DEF, LS.get('ddt_opts', {}));
  const clamp01 = v => Math.max(0, Math.min(1, +v || 0));
  // music volume: every <audio> in the game goes through this one knob, whatever volume the scene asked for
  const VD = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'volume'), live = new Set();
  const real = el => VD.set.call(el, clamp01(el._want == null ? 1 : el._want) * clamp01(el.id === 'call' ? O.sfx : O.music));
  Object.defineProperty(HTMLMediaElement.prototype, 'volume', { configurable: true, get() { return this._want == null ? 1 : this._want; }, set(v) { this._want = clamp01(v); live.add(this); real(this); } });
  const play0 = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { live.add(this); real(this); return play0.apply(this, arguments); };
  const applyOpts = () => { live.forEach(real); try { if (typeof DDTSfx !== 'undefined' && DDTSfx.gain) DDTSfx.gain(O.sfx); } catch (e) {} };
  const setOpt = (k, v) => { O[k] = v; LS.set('ddt_opts', O); applyOpts(); };
  addEventListener('storage', e => { if (e.key === 'ddt_opts') { O = Object.assign({}, DEF, LS.get('ddt_opts', {})); applyOpts(); } });
  if (APPSHELL) return { opt: k => O[k], set: setOpt };

  // ---------- what's in your hands: 'touch', 'keys' or 'pad' ----------
  let mode = ('ontouchstart' in window || navigator.maxTouchPoints > 0) && !matchMedia('(pointer: fine)').matches ? 'touch' : 'keys';
  mode = (() => { try { return sessionStorage.ddt_mode || mode; } catch (e) { return mode; } })();
  const setMode = m => { if (m === mode) return; mode = m; try { sessionStorage.ddt_mode = m; } catch (e) {} document.documentElement.dataset.input = m; dispatchEvent(new CustomEvent('ddt-input', { detail: m })); };
  document.documentElement.dataset.input = mode;
  addEventListener('pointerdown', e => setMode(e.pointerType === 'touch' ? 'touch' : 'keys'), true);
  addEventListener('keydown', e => { if (e.isTrusted) setMode('keys'); }, true);
  // "TAP TO START" reads right for whatever you're holding
  const say = s => typeof s !== 'string' || mode === 'touch' || s.indexOf('TAP') < 0 ? s : s.replace(/^TAP A PLAYER TO PICK/, 'CHOOSE A PLAYER').replace(/^(\s*)TAP (TO|A|AGAIN)\b/, (m, a, b) => a + (b === 'TO' ? (mode === 'pad' ? 'PRESS Ⓐ TO' : 'CLICK OR PRESS ENTER TO') : b === 'A' ? 'PICK A' : (mode === 'pad' ? 'PRESS Ⓐ AGAIN' : 'CLICK AGAIN')));
  const controls = s => mode !== 'pad' ? s : String(s || '').replace(/◀ ▶|◀▶/g, 'STICK').replace(/▲ ▼|▲▼/g, 'STICK').replace(/▲/g, 'UP').replace(/▼/g, 'DOWN').replace(/HOLD SPACE/g, 'HOLD Ⓐ').replace(/\bSPACE\b/g, 'Ⓐ').replace(/\bSHIFT\b/g, 'Ⓑ').replace(/ARROWS|ARROW KEYS|WASD/g, 'STICK').replace(/\bENTER\b/g, 'Ⓐ').replace(/\bESC\b/g, '☰');

  // ---------- rumble ----------
  function buzz(ms, k = 1) {
    if (!O.vib) return; ms = Math.min(600, ms);
    try { const p = pad(); if (mode === 'pad' && p && p.vibrationActuator && p.vibrationActuator.playEffect) { p.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, 0.7 * k), weakMagnitude: Math.min(1, 0.9 * k) }); return; } } catch (e) {}
    try { if (mode === 'touch' && navigator.vibrate) navigator.vibrate(Math.round(ms * 0.35)); } catch (e) {}
  }

  // ---------- DOM menus: move the highlight with arrows / stick to whichever button is that way ----------
  const shown = el => { if (!el || el.disabled) return false; const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false; const c = getComputedStyle(el); return c.visibility !== 'hidden' && c.display !== 'none' && c.pointerEvents !== 'none'; };
  const SCOPES = ['#ddt-shell.on', '#panel', '#intro.on', '#result.on', '#menu.on', '#cut.on', '#ui'];
  function scope() { for (const q of SCOPES) { const el = document.querySelector(q); if (el && shownBox(el)) return el; } return null; }
  const shownBox = el => { const c = getComputedStyle(el); return c.display !== 'none' && c.visibility !== 'hidden' && el.getBoundingClientRect().width > 4; };
  const items = sc => [...sc.querySelectorAll('button,a.btn,a[href],input[type=range]')].filter(shown);
  function domMenu() {   // a menu made of real buttons is up (not a game being played)
    if (document.querySelector('#ddt-shell.on')) return document.querySelector('#ddt-shell');
    if (window.DDT_DRIVING || (PAGE === 'arcade' && window.DDT_PLAYING) || PAGE === 'hub' || PAGE === 'story') return null;
    const sc = scope(); return sc && items(sc).length ? sc : null;
  }
  function move(dir) {
    const sc = domMenu(); if (!sc) return false; const L = items(sc); if (!L.length) return false; let cur = document.activeElement; if (!L.includes(cur)) { (sc.querySelector('[data-first]') || L[0]).focus({ preventScroll: false }); return true; }
    if (cur.type === 'range' && (dir === 'L' || dir === 'R')) { cur.value = +cur.value + (dir === 'R' ? 10 : -10); cur.dispatchEvent(new Event('input', { bubbles: true })); return true; }
    const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bd = 1e9;
    for (const el of L) { if (el === cur) continue; const b = el.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2, dx = bx - ax, dy = by - ay;
      const ov = (dir === 'L' || dir === 'R') ? Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) : Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const main = dir === 'L' ? -dx : dir === 'R' ? dx : dir === 'U' ? -dy : dy, side = dir === 'L' || dir === 'R' ? Math.abs(dy) : Math.abs(dx); if (main < 4) continue;
      const d = main + side * (ov > 0 ? 0.35 : 2.4); if (d < bd) { bd = d; best = el; } }
    if (!best && (dir === 'U' || dir === 'D')) best = dir === 'D' ? L[0] : L[L.length - 1];
    if (best) { best.focus(); best.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); try { DDTSfx.play('ui_tap', { vol: 0.35 }); } catch (e) {} } return true;
  }
  // nothing highlighted yet? Ⓐ / ENTER presses the obvious button (START, CONTINUE, NEXT BOSS)
  const primary = sc => [...sc.querySelectorAll('[data-first],#go,#rn,#cont,#again2,#again')].find(shown) || null;
  const DIRK = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D' };
  document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.repeat || !e.isTrusted) return; const sc = domMenu(); if (!sc || items(sc).includes(document.activeElement)) return; const d = primary(sc); if (d) { e.preventDefault(); e.stopImmediatePropagation(); d.click(); } }, true);
  document.addEventListener('keydown', e => {   // PC: arrows drive every button menu the same way the controller does
    if (DIRK[e.key] && domMenu()) { if (move(DIRK[e.key])) { e.preventDefault(); e.stopImmediatePropagation(); } }
  }, true);

  // ---------- the controller ----------
  const pad = () => { let L = []; try { L = window.top.navigator.getGamepads(); } catch (e) {} let p = [...(L || [])].find(q => q && q.connected && q.buttons.length > 9); if (!p) try { p = [...navigator.getGamepads()].find(q => q && q.connected && q.buttons.length > 9); } catch (e) {} return p || null; };
  const downK = {}; const key = (k, on) => { if (!!downK[k] === !!on) return; downK[k] = on; const t = document.activeElement && document.activeElement !== document.body && document.contains(document.activeElement) && document.activeElement.tagName !== 'INPUT' ? document.body : document.body; t.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true, cancelable: true })); };
  const tapK = k => { key(k, true); setTimeout(() => key(k, false), 60); };
  const releaseAll = () => { for (const k in downK) key(k, false); };
  let prev = {}, rep = {}, wasOn = false, quietUntil = 0;
  function poll() {
    requestAnimationFrame(poll); const p = pad();
    if (!p) { if (wasOn) { wasOn = false; releaseAll(); if (canPause() && !paused) pause('CONTROLLER UNPLUGGED'); } return; } wasOn = true;
    const b = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.45)), ax = p.axes || [], x = Math.abs(ax[0]) > 0.38 ? ax[0] : 0, y = Math.abs(ax[1]) > 0.38 ? ax[1] : 0;
    const diag = Math.abs(x) > 0.38 && Math.abs(y) > 0.38, S = { L: b(14) || (x < 0 && (diag || Math.abs(x) >= Math.abs(y))), R: b(15) || (x > 0 && (diag || Math.abs(x) >= Math.abs(y))), U: b(12) || (y < 0 && (diag || Math.abs(y) > Math.abs(x))), D: b(13) || (y > 0 && (diag || Math.abs(y) > Math.abs(x))), a: b(0), b: b(1), x: b(2), y: b(3), lb: b(4), rb: b(5), lt: b(6), rt: b(7), view: b(8), start: b(9) };
    if (!document.hasFocus() && !(window.top !== window && window.top.document.hasFocus())) { prev = S; return; }
    const any = Object.values(S).some(Boolean); if (any) setMode('pad');
    const now = performance.now(), hit = k => S[k] && !prev[k], again = k => { if (hit(k)) { rep[k] = now + 380; return true; } if (S[k] && now > rep[k]) { rep[k] = now + 120; return true; } return false; };
    if (now < quietUntil) { prev = S; return; }
    if (hit('start')) { prev = S; if (paused) resume(); else if (canPause()) pause(); else if (domMenu()) { const f = document.activeElement; f && f.click && f.click(); } else tapK('Enter'); return; }
    if (hit('view')) tapK('m');
    const dom = domMenu();
    if (dom) { releaseAll(); for (const k of ['L', 'R', 'U', 'D']) if (again(k)) move(k);
      if (hit('a')) { const L = items(dom), f = document.activeElement; if (L.includes(f)) { f.click(); quietUntil = now + 140; } else { const d = primary(dom); if (d) { d.click(); quietUntil = now + 140; } else move('D'); } }
      if (hit('b')) { const bk = document.querySelector('#ddt-shell.on [data-back],#panel #back,#intro.on #back,#result.on #all,#result.on #cont,.scr#menu.on #home'); if (bk && shown(bk)) { bk.click(); quietUntil = now + 140; } } }
    else if (window.DDT_DRIVING) { key('ArrowLeft', S.L); key('ArrowRight', S.R); key('ArrowUp', S.rt || S.a); key('ArrowDown', S.lt || S.b); key('x', S.x || S.rb || S.lb); if (hit('a') || hit('b')) nudgeDom(); }
    else if (PAGE === 'arcade') { key('ArrowLeft', S.L); key('ArrowRight', S.R); key('ArrowUp', S.U); key('ArrowDown', S.D); key(' ', S.a || S.x || S.rt); key('Shift', S.b || S.y || S.lt || S.rb || S.lb); }
    else { const K = { L: 'ArrowLeft', R: 'ArrowRight', U: 'ArrowUp', D: 'ArrowDown' };   // cutscenes and the phone: steps, with repeat
      const gm = window.DDT_HELD;   // the few story mini-games need the direction held down, not stepped
      for (const k in K) { if (gm) key(K[k], S[k]); else if (again(k)) { key(K[k], false); tapK(K[k]); } }
      if (gm) key(' ', S.a || S.x); else if (hit('a') || hit('x')) tapK('Enter'); if (hit('b')) tapK('Escape'); nudge2(hit); }
    prev = S;
  }
  const nudgeDom = () => {}, nudge2 = h => { if (h('a')) { const q = document.querySelector('#vm'), n = document.querySelector('#cut #next'); } };
  if ('getGamepads' in navigator) requestAnimationFrame(poll);

  // ---------- pause ----------
  let paused = false, onQuit = null, restart = null, box = null;
  const canPause = () => !!(window.DDT_DRIVING || (PAGE === 'arcade' && window.DDT_PLAYING) || PAGE === 'story' || PAGE === 'hub');
  const css = `
  #ddt-shell{position:fixed;inset:0;z-index:20000;display:none;align-items:center;justify-content:center;background:rgba(6,8,14,.72);font-family:'Press Start 2P',monospace;color:#fff;touch-action:manipulation}
  #ddt-shell.on{display:flex;animation:ddtin .16s ease-out}
  @keyframes ddtin{from{opacity:0}to{opacity:1}} @keyframes ddtpop{from{transform:translateY(14px) scale(.97);opacity:0}to{transform:none;opacity:1}}
  #ddt-shell .bx{box-sizing:border-box;width:min(92vw,620px);max-height:94vh;overflow:auto;background:linear-gradient(#141b29,#10151f);border:3px solid #f7c418;box-shadow:0 0 0 3px #0b0e15,8px 8px 0 #000;padding:clamp(12px,3vh,24px) clamp(14px,3vw,28px);font-size:clamp(9px,2.4vh,14px);line-height:1.7;animation:ddtpop .2s ease-out;touch-action:pan-y}
  #ddt-shell h2{margin:0 0 .7em;color:#f7c418;font-size:1.7em;font-weight:normal;text-align:center;text-shadow:3px 3px 0 #2c6cd6;line-height:1.3}
  #ddt-shell .why{color:#e9665a;text-align:center;margin:-.4em 0 .9em}
  #ddt-shell .col{display:flex;flex-direction:column;gap:.65em} #ddt-shell .two{display:grid;grid-template-columns:1fr 1fr;gap:.65em}
  #ddt-shell button{font:inherit;color:#fff;background:#1d2638;border:3px solid #3a4a6a;padding:.75em .9em;min-height:44px;cursor:pointer;text-align:center;line-height:1.35}
  #ddt-shell button:hover,#ddt-shell button:focus{background:#2c6cd6;border-color:#f7c418;outline:none} #ddt-shell button.hot{border-color:#f7c418}
  #ddt-shell .rowx{display:grid;grid-template-columns:9.5em 1fr 3.6em;align-items:center;gap:.8em;margin:.55em 0} #ddt-shell .rowx b{font-weight:normal;color:#cfd8e8}
  #ddt-shell input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:34px;background:transparent;cursor:pointer;margin:0;touch-action:none} #ddt-shell input[type=range]:focus{outline:none}
  #ddt-shell input[type=range]::-webkit-slider-runnable-track{height:10px;background:linear-gradient(90deg,#f7c418 var(--v,100%),#2a3346 var(--v,100%));border:2px solid #000}
  #ddt-shell input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:28px;margin-top:-11px;background:#fff;border:3px solid #10151f;box-shadow:2px 2px 0 #000} #ddt-shell input[type=range]:focus::-webkit-slider-thumb{background:#f7c418}
  #ddt-shell input[type=range]::-moz-range-track{height:10px;background:#2a3346;border:2px solid #000} #ddt-shell input[type=range]::-moz-range-progress{height:10px;background:#f7c418}
  #ddt-shell table{width:100%;border-collapse:collapse;font-size:.86em} #ddt-shell td{padding:.42em .3em;border-bottom:1px solid #26314a;vertical-align:top} #ddt-shell td:first-child{color:#f7c418;white-space:nowrap;padding-right:1em}
  #ddt-shell .tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:.5em;margin-bottom:.7em} #ddt-shell .tabs .on{background:#f7c418;color:#10151f;border-color:#f7c418}
  #ddt-shell .tg{display:grid;grid-template-columns:repeat(auto-fill,minmax(15.5em,1fr));gap:.55em;font-size:.8em} #ddt-shell .tr{display:flex;gap:.7em;align-items:center;background:#1a2233;border:2px solid #2d3a56;padding:.55em .6em;line-height:1.5}
  #ddt-shell .tr i{font-style:normal;font-size:1.9em;width:1.5em;text-align:center;filter:grayscale(1) brightness(.45)} #ddt-shell .tr.on{border-color:#f7c418;background:#2a2616} #ddt-shell .tr.on i{filter:none} #ddt-shell .tr b{display:block;font-weight:normal;color:#7f8bab} #ddt-shell .tr.on b{color:#f7c418} #ddt-shell .tr span{color:#8f9bbb;font-size:.86em}
  #ddt-trophy{position:fixed;left:50%;top:14px;transform:translate(-50%,-130%);z-index:21000;display:flex;gap:12px;align-items:center;background:#10151ff2;border:3px solid #f7c418;box-shadow:5px 5px 0 #000;padding:10px 16px;font:clamp(8px,2vh,12px)/1.7 'Press Start 2P',monospace;color:#fff;transition:transform .35s cubic-bezier(.2,1.3,.4,1);pointer-events:none;white-space:nowrap} #ddt-trophy.on{transform:translate(-50%,0)} #ddt-trophy i{font-style:normal;font-size:2.2em} #ddt-trophy small{color:#f7c418;font-size:.85em;display:block}
  #ddt-pause{position:fixed;left:50%;top:0;transform:translateX(-50%);z-index:9500;width:60px;height:44px;border:0;background:radial-gradient(closest-side,rgba(247,196,24,.0),transparent);display:none;padding:0 0 10px;align-items:center;justify-content:center;cursor:pointer}
  #ddt-pause:before,#ddt-pause:after{content:'';width:6px;height:18px;background:#fff;margin:0 3px;box-shadow:2px 2px 0 #000} #ddt-pause:hover:before,#ddt-pause:hover:after{background:#f7c418} #ddt-pause.on{display:flex}
  html[data-input=pad] body{cursor:none}
  .btn:focus,.card:focus,.pill:focus{outline:3px solid #fff!important;outline-offset:1px}`;
  function mount() { if (box) return box; const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    box = document.createElement('div'); box.id = 'ddt-shell'; document.body.appendChild(box);
    ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend', 'mousedown', 'wheel'].forEach(ev => box.addEventListener(ev, e => e.stopPropagation()));
    const pb = document.createElement('button'); pb.id = 'ddt-pause'; pb.setAttribute('aria-label', 'Pause'); pb.onclick = e => { e.stopPropagation(); pause(); }; pb.addEventListener('pointerdown', e => e.stopPropagation()); document.body.appendChild(pb);
    setInterval(() => pb.classList.toggle('on', !!(window.DDT_DRIVING || (PAGE === 'arcade' && window.DDT_PLAYING)) && !paused), 200); return box; }
  const panel = html => { mount(); box.innerHTML = `<div class="bx">${html}</div>`; box.classList.add('on'); setTimeout(() => { const f = box.querySelector('[data-first]') || box.querySelector('button'); f && f.focus({ preventScroll: true }); }, 0); };
  const on = (q, f) => { const el = box.querySelector(q); if (el) el.onclick = e => { e.stopPropagation(); try { DDTSfx.play('ui_tap'); } catch (_) {} f(e); }; };
  const hush = h => { try { if (typeof DDTSfx !== 'undefined' && DDTSfx.hush) DDTSfx.hush(h); } catch (e) {} };
  function pause(why) {
    if (paused || document.querySelector('#ddt-shell.on')) return; paused = window.DDT_PAUSED = true; releaseAll(); hush(true); drawPause(why);
  }
  function drawPause(why) {
    const inGame = PAGE === 'arcade' && window.DDT_PLAYING, leave = window.DDT_DRIVING || inGame || PAGE === 'story' ? 'LEAVE THIS' : null;
    panel(`<h2>PAUSED</h2>${why ? `<div class="why">${why}</div>` : ''}<div class="col"><button data-first data-back class="hot" id="sh-r">RESUME</button>${inGame ? '<button id="sh-re">START THIS ONE OVER</button>' : ''}<div class="two"><button id="sh-o">OPTIONS</button><button id="sh-c">CONTROLS</button></div>${inGame ? '<button id="sh-q">QUIT THIS GAME</button>' : ''}<button id="sh-m">SAVE + MAIN MENU</button></div>`);
    on('#sh-r', resume); on('#sh-o', () => options(() => drawPause())); on('#sh-c', () => help(() => drawPause()));
    on('#sh-re', () => { resume(); api.restart && api.restart(); }); on('#sh-q', () => { resume(); api.quit && api.quit(); });
    on('#sh-m', () => { resume(); DDT.nav(ROOT + 'index.html'); });
  }
  function resume() { paused = window.DDT_PAUSED = false; hush(false); close(); quietUntil = performance.now() + 160; try { document.activeElement && document.activeElement.blur(); } catch (e) {} }
  const close = () => { if (box) { box.classList.remove('on'); box.innerHTML = ''; } };
  addEventListener('keydown', e => {
    if (document.querySelector('#ddt-shell.on')) { if (e.key === 'Escape' || (paused && (e.key === 'p' || e.key === 'P'))) { e.preventDefault(); e.stopImmediatePropagation(); const b = box.querySelector('[data-back]'); if (b) b.click(); } else if (!DIRK[e.key] && e.key !== 'Tab' && e.key !== 'Enter' && e.key !== ' ') e.stopImmediatePropagation(); else if (e.key === 'Enter' || e.key === ' ') e.stopImmediatePropagation(); return; }
    if (e.repeat) return; const esc = e.key === 'Escape' && (window.DDT_DRIVING || (PAGE === 'arcade' && window.DDT_PLAYING));
    if ((esc || e.key === 'p' || e.key === 'P') && canPause()) { e.preventDefault(); e.stopImmediatePropagation(); pause(); }
  }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden && !paused && (window.DDT_DRIVING || (PAGE === 'arcade' && window.DDT_PLAYING))) pause(); });

  // ---------- options ----------
  function options(back) {
    const lefty = () => ((DDT.get() || {}).hand) === 'L', tg = (id, n, v) => `<button id="${id}">${n}: <span style="color:${v ? '#7dffb0' : '#e9a59a'}">${v ? 'ON' : 'OFF'}</span></button>`;
    const FS = !!(window.top.document.documentElement.requestFullscreen) && !(window.top.Capacitor && window.top.Capacitor.isNativePlatform && window.top.Capacitor.isNativePlatform());
    panel(`<h2>OPTIONS</h2>
      <div class="rowx"><b>MUSIC</b><input data-first id="op-m" type="range" min="0" max="100" step="10" aria-label="Music volume"><span id="op-mv"></span></div>
      <div class="rowx"><b>SOUND FX</b><input id="op-s" type="range" min="0" max="100" step="10" aria-label="Sound effects volume"><span id="op-sv"></span></div>
      <div class="two" style="margin-top:.8em">${tg('op-v', mode === 'pad' ? 'RUMBLE' : 'VIBRATION', O.vib)}${tg('op-k', 'SCREEN SHAKE', O.shake)}<button id="op-h">BIG BUTTON: <span style="color:#7dffb0">${lefty() ? 'LEFT' : 'RIGHT'} THUMB</span></button>${FS ? tg('op-f', 'FULL SCREEN', !!window.top.document.fullscreenElement) : ''}</div>
      <div class="col" style="margin-top:.8em"><button id="op-c">CONTROLS</button><button data-back class="hot" id="op-b">DONE</button></div>`);
    const sl = (id, k) => { const el = box.querySelector(id), lab = box.querySelector(id + 'v'), show = () => { el.style.setProperty('--v', el.value + '%'); lab.textContent = el.value; }; el.value = Math.round(O[k] * 100); show(); el.oninput = () => { setOpt(k, el.value / 100); show(); if (k === 'sfx') { try { DDTSfx.play('ui_tap'); } catch (e) {} } }; };
    sl('#op-m', 'music'); sl('#op-s', 'sfx'); hush(false); if (paused) setTimeout(() => 0, 0);
    const re = id => { options(back); setTimeout(() => { const f = box.querySelector(id); f && f.focus(); }, 10); };
    on('#op-v', () => { setOpt('vib', O.vib ? 0 : 1); buzz(260); re('#op-v'); }); on('#op-k', () => { setOpt('shake', O.shake ? 0 : 1); re('#op-k'); });
    on('#op-h', () => { const s = DDT.get(); s.hand = s.hand === 'L' ? 'R' : 'L'; if (DDT.load() || true) DDT.save(s); re('#op-h'); });
    on('#op-f', () => { const D = window.top.document; (D.fullscreenElement ? D.exitFullscreen() : D.documentElement.requestFullscreen()).catch(() => {}); setTimeout(() => re('#op-f'), 250); });
    on('#op-c', () => help(() => options(back))); on('#op-b', () => { if (paused) hush(true); back ? back() : close(); });
  }
  // ---------- controls ----------
  const HELP = {
    pad: [['LEFT STICK / D-PAD', 'Move · steer · pick'], ['Ⓐ', 'Do it: jump, blast, reel, talk, select'], ['Ⓑ', 'Second action (hold breath, slide, bag) · go back'], ['RT / LT', 'Gas / brake in the van'], ['RB or Ⓧ', 'Hold in a corner to DRIFT'], ['☰ MENU', 'Pause'], ['⧉ VIEW', 'Music on / off']],
    keys: [['ARROWS or WASD', 'Move · steer · pick'], ['SPACE or ENTER', 'Do it: jump, blast, reel, talk, select'], ['SHIFT, Q or E', 'Second action (hold breath, slide, bag)'], ['UP / DOWN', 'Gas / brake in the van'], ['Hold SPACE', 'DRIFT on the Auto Road'], ['MOUSE', 'Click anything you can see'], ['ESC or P', 'Pause'], ['M', 'Music on / off']],
    touch: [['LEFT THUMB', 'Touch anywhere on that side and slide to move'], ['BIG BUTTON', 'Do it. It moves to your strong thumb in OPTIONS'], ['TAP', 'Pick, talk, probe, sniff: tap right on the thing'], ['DRIVING', 'Touch a side to steer · both sides = gas · bottom corners = brake'], ['DRIFT ▶', 'Hold a bottom corner on the Auto Road'], ['❚❚', 'Pause']] };
  function help(back, tab) { tab = tab || mode;
    panel(`<h2>CONTROLS</h2><div class="tabs">${[['pad', 'XBOX'], ['keys', 'PC'], ['touch', 'PHONE']].map(([k, n]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div><table>${HELP[tab].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table><div class="col" style="margin-top:.9em"><button data-first data-back class="hot" id="hp-b">BACK</button></div>`);
    box.querySelectorAll('[data-t]').forEach(b => b.onclick = e => { e.stopPropagation(); help(back, b.dataset.t); }); on('#hp-b', () => back ? back() : close()); }

  // ---------- trophies: earned from what's already in your save, so old saves get credit ----------
  const G = 'dodge sprinkler cable septic overflow camera gag pull claw pour jetter stairs dogs crawl kitty detective flush poop bubble beads superron locate steamer'.split(' ');
  const star = (id, d) => (d == null ? Math.max(...[0, 1, 2].map(q => LS.get(`ddt_${id}_${q}`, 0) || 0)) : LS.get(`ddt_${id}_${d}`, 0) || 0), sv = () => LS.get('ddt_save', {}) || {}, stt = () => sv().stats || {}, rec = () => LS.get('ddt_drive_rec', {}).tot || {}, flag = k => !!LS.get('ddt_flags', {})[k];
  const TROPHIES = [
    ['first', '🪠', 'FIRST FLUSH', 'Finish your first job', () => (sv().jobs || stt().jobs || 0) >= 1 || G.some(i => star(i) > 0)],
    ['perfect', '⭐', 'CLEAN WORK', 'Get 3 stars on any mini-game', () => G.some(i => star(i) === 3)],
    ['sampler', '🧰', 'JACK OF ALL DRAINS', 'Win 12 different mini-games', () => G.filter(i => star(i) > 0).length >= 12],
    ['all', '👑', 'MASTER PLUMBER', 'Win every mini-game', () => G.every(i => star(i) > 0)],
    ['allstar', '💎', 'NOT A DROP SPILLED', '3 stars on every mini-game', () => G.every(i => star(i) === 3)],
    ['hard', '🔥', 'HARD WATER', 'Win any mini-game on HARD', () => G.some(i => star(i, 2) > 0)],
    ['rat', '🐀', 'DETHRONED', 'Beat THE RAT KING', () => flag('ratking') || ((LS.get('ddt_songs', {}).unl) || []).includes('under_the_trailer.mp3')],
    ['fat', '🧈', 'BERG BUSTER', 'Beat THE FATBERG', () => flag('fatberg') || star('superron') > 0],
    ['wipe', '👻', 'NOT FLUSHABLE', 'Beat THE UNFLUSHABLE in Pipe Invaders', () => flag('unflushable')],
    ['grease', '🍳', 'TRAP CLEANED', 'Beat BIG GREASY in Grease Bobble', () => flag('biggreasy')],
    ['rush', '🥊', 'DRAIN THE SWAMP', 'Clear BOSS RUSH in the arcade', () => flag('rush')],
    ['wed', '💍', 'IN SICKNESS AND IN SEWAGE', 'Get married under the trailer', () => flag('wed')],
    ['drift', '🏁', 'MOUNTAIN KING', 'Beat the Clog Kings down the Auto Road', () => ((LS.get('ddt_songs', {}).unl) || []).includes('too_sexy_for_this_truck.mp3')],
    ['race', '🚐', 'FASTER THAN THE CROWN', 'Win a Clog Kings race', () => (LS.get('ddt_race_wins', 0) || 0) > 0 || (stt().racesWon || 0) > 0],
    ['miles', '🛣️', 'LONG HAUL', 'Drive 100 miles in one run', () => (LS.get('ddt_best_drive', 0) || 0) >= 100],
    ['moose', '🫎', 'BRAKE FOR MOOSE', '...you did not brake for the moose', () => (rec().moose || 0) + (stt().moose || 0) > 0],
    ['rep', '📈', 'WORD OF MOUTH', 'Reach 50 reputation', () => (sv().rep || 0) >= 50],
    ['jobs', '💩', 'NUMBER TWO HUNDRED', 'Finish 100 jobs', () => (stt().jobs || 0) >= 100],
    ['van', '🔑', 'ALL OURS', 'Pay off the van', () => !!sv().v && sv().loan <= 0 && (sv().jobs > 0 || (stt().jobs || 0) > 0)],
    ['year', '📅', 'ONE YEAR DOWN', 'Finish the year', () => !!sv().finished || !!sv().year2],
    ['ron', '📞', "IT'S ROD", 'Finally meet Ron', () => !!sv().metRon],
  ];
  let queue = [], showing = false;
  function toast() { if (showing || !queue.length) return; showing = true; mount(); const [, ic, n] = queue.shift(); let el = document.getElementById('ddt-trophy'); if (!el) { el = document.createElement('div'); el.id = 'ddt-trophy'; document.body.appendChild(el); }
    el.innerHTML = `<i>${ic}</i><div><small>TROPHY</small>${n}</div>`; void el.offsetWidth; el.classList.add('on'); try { DDTSfx.play('success_chime', { vol: 0.5 }); } catch (e) {} buzz(200, 0.6); setTimeout(() => { el.classList.remove('on'); setTimeout(() => { showing = false; toast(); }, 450); }, 2800); }
  function check(quiet) { const got = LS.get('ddt_trophies', {}); let n = 0; for (const t of TROPHIES) { if (got[t[0]]) continue; let ok = false; try { ok = t[4](); } catch (e) {} if (ok) { got[t[0]] = Date.now(); n++; queue.push(t); } } if (n) { LS.set('ddt_trophies', got); if (queue.length > 3) queue = queue.slice(-3); if (!quiet) toast(); } return n; }
  function flagSet(k) { const f = LS.get('ddt_flags', {}); if (!f[k]) { f[k] = 1; LS.set('ddt_flags', f); } check(); }
  function trophies(back) { check(true); queue = []; const got = LS.get('ddt_trophies', {}), n = TROPHIES.filter(t => got[t[0]]).length;
    panel(`<h2>TROPHY CASE</h2><div style="text-align:center;color:#9fb3d9;margin:-.5em 0 .8em">${n} OF ${TROPHIES.length}</div><div class="tg">${TROPHIES.map(t => `<div class="tr ${got[t[0]] ? 'on' : ''}"><i>${t[1]}</i><div><b>${t[2]}</b><span>${t[3]}</span></div></div>`).join('')}</div><div class="col" style="margin-top:.9em"><button data-first data-back class="hot" id="tr-b">BACK</button></div>`); box.firstChild.style.width = 'min(94vw,860px)'; on('#tr-b', () => back ? back() : close()); }

  const boot = () => { mount(); applyOpts(); setTimeout(() => check(), 1400); };
  if (document.body) boot(); else addEventListener('DOMContentLoaded', boot);
  const api = { opt: k => O[k], set: setOpt, get mode() { return mode; }, get paused() { return paused; }, say, controls, buzz, pause, resume, options, help, trophies, check, flag: flagSet, domMenu, restart: null, quit: null, shake: v => O.shake ? v : 0, sfx: () => O.sfx };
  return api;
})();
