/* =====================================================================
   THE BOSSES. Loaded after games.js.
   Every boss: an entrance, attacks you can read coming, a mood change at half health, and a proper death.
     THE UNFLUSHABLE  — Pipe Invaders   · a wipe the size of a bedsheet. Cries, unrolls, swoops, then TEARS IN HALF.
     BIG GREASY       — Grease Bobble   · foam him up with bubbles, then run in and pop a chunk off.
     THE FATBERG      — Super Ron       · charges, belly-slams, burps up minions. Bait him into the wall.
     THE RAT KING     — Under the Trailer · turn-based, but you BLOCK his moves with timing.
   ===================================================================== */
const BOSS = {
  intro(s, name, sub, spr, col) { s.bi = { name, sub, spr, col: col || '#e9665a', t: 0, D: 2.5 }; SFX('boss_growl', { vol: 0.85 }); s.shake = 0.5; },
  step(s, dt, I) { const b = s.bi; if (!b) return false; const p = b.t; b.t += dt; if (p < 0.55 && b.t >= 0.55) { SFX('metal_clunk', { vol: 0.8 }); s.shake = 0.45; } if (b.t > 1.1 && I && (I.Ap || I.ptr.clicked)) b.t = b.D; if (b.t >= b.D) { s.bi = null; return false; } return true; },
  frame(im, f, x, by, h, flip, a, sq) { if (!im) return; const cw = im.width / 8, w = h * cw / im.height; g.save(); if (a != null) g.globalAlpha = a; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.translate(x, by); g.scale((flip ? -1 : 1) * (1 / (sq || 1)), sq || 1); g.drawImage(im, f * cw, 0, cw, im.height, -w / 2, -h, w, h); g.restore(); },
  draw(s) {   // the entrance: hazard tape, his picture, his name
    const b = s.bi; if (!b) return; const t = b.t, inn = Math.min(1, t / 0.3), out = Math.max(0, (t - b.D + 0.35) / 0.35), k = (1 - Math.pow(1 - inn, 3)) * (1 - out);
    g.save(); g.fillStyle = `rgba(6,4,8,${0.72 * k})`; g.fillRect(0, 0, W, H);
    const band = (y, dir) => { g.save(); g.translate(0, y); g.beginPath(); g.rect(dir > 0 ? 0 : W * (1 - k), 0, W * k, 14); g.clip(); R(0, 0, W, 14, '#f7c418'); g.fillStyle = '#15110a'; for (let x = -30 + ((t * 60 * dir) % 28 + 28) % 28; x < W + 30; x += 28) { g.beginPath(); g.moveTo(x, 14); g.lineTo(x + 14, 0); g.lineTo(x + 26, 0); g.lineTo(x + 12, 14); g.fill(); } g.restore(); };
    band(70, 1); band(188, -1); g.fillStyle = `rgba(20,8,10,${0.92 * k})`; g.fillRect(0, 84, W, 104);
    for (let i = 0; i < 9; i++) { const y = 90 + i * 11; g.fillStyle = `rgba(233,102,90,${0.12 * k})`; g.fillRect(((i * 97 + t * 340) % 620) - 140, y, 120, 2); }
    const im = b.spr && MG(b.spr); if (im) BOSS.frame(im, b.fr != null ? b.fr : 4, lerp(W + 90, 372, k) + (t < 1 ? (Math.random() - 0.5) * 3 : 0), 190, 122, false, 1);
    const sl = Math.min(1, Math.max(0, (t - 0.45) / 0.16)); if (sl > 0) { const z = 1 + (1 - sl) * 1.6; g.globalAlpha = sl * (1 - out); T('W A R N I N G', 30, 104, Math.floor(t * 6) % 2 ? '#f7c418' : '#8a6a18', 6);
      g.translate(30, 132); g.scale(z, z); let n = 20; g.font = n + 'px "Press Start 2P", monospace'; while (n > 10 && g.measureText(b.name).width > 268) g.font = (--n) + 'px "Press Start 2P", monospace'; g.fillStyle = '#000'; g.fillText(b.name, 2.5, 2.5); g.fillStyle = b.col; g.textBaseline = 'middle'; g.fillText(b.name, 0, 0); g.setTransform(3, 0, 0, 3, 0, 0); g.globalAlpha = Math.min(1, Math.max(0, (t - 0.9) * 4)) * (1 - out); T(b.sub, 30, 160, '#e8dcc0', 6); }
    g.restore(); },
  bar(s, name, hp, max, y) {   // name + health, with a white sliver that drains after each hit
    const w = 190, x = (W - w) / 2; s.blag = s.blag == null ? 1 : Math.max(hp / max, s.blag - 0.006); R(x - 4, y - 3, w + 8, 21, 'rgba(10,8,12,.82)'); R(x - 4, y - 3, w + 8, 1, '#e9665a'); T(name, W / 2, y + 4, '#ffd9d2', 6, 'center'); R(x, y + 10, w, 5, '#331418'); R(x, y + 10, w * s.blag, 5, '#fff2d8'); R(x, y + 10, w * Math.max(0, hp) / max, 5, hp / max <= 0.5 ? '#f2803a' : '#e9464a'); for (let i = 1; i < Math.min(max, 16); i++) R(x + w * i / max, y + 10, 1, 5, 'rgba(0,0,0,.55)'); },
  boom(s, x, y, cols, n) { for (let i = 0; i < (n || 5); i++) PUFF(s, x + (Math.random() - 0.5) * 50, y + (Math.random() - 0.5) * 40, cols[i % cols.length], 12, 150, 1); s.shake = 0.5; },
  flag(k) { try { DDTShell.flag(k); } catch (e) {} },
};

/* ===================== THE UNFLUSHABLE (Pipe Invaders) ===================== */
{ const G = GAMES.find(q => q.id === 'flush'), init0 = G.init, up0 = G.update, draw0 = G.draw;
  G.how = [...G.how.slice(0, 3), 'Clear them all before they reach the bottom, and THE UNFLUSHABLE comes down the line. Shoot him. Dodge what he unrolls.'];
  G.init = function (s) { init0.call(this, s); s.boss = null; s.sheets = []; };
  G.startBoss = function (s) { const hp = [16, 22, 28][s.diff]; s.boss = { L: [{ x: 240, y: -60, hp, max: hp, sz: 104, t: 0, atk: 1.6, st: 'in', ph: 0, dir: 1, fl: 0 }], max: hp, split: false }; s.drips = []; s.duck = null; s.nextDuck = 99;
    s.shield = []; for (let k = 0; k < 4; k++) { const x0 = 70 + k * 100; for (let yy = 0; yy < 3; yy++) for (let xx = 0; xx < 9; xx++) { if (yy === 0 && (xx === 0 || xx === 8)) continue; if (yy === 2 && xx >= 3 && xx <= 5) continue; s.shield.push({ x: x0 + xx * 4, y: 200 + yy * 4 }); } }   // fresh cover
    BOSS.intro(s, 'THE UNFLUSHABLE', 'The box said flushable. The box lied.', 'boss_wipe', '#f4efe2'); s.bi.fr = 2; };
  G.hurtBoss = function (s, why) { if (s.inv > 0) return; s.pants--; s.hits++; s.inv = 1.4; s.shake = 0.35; PUFF(s, s.px, s.py - 8, '#e8e4d8', 14, 80); POP(s, s.px, s.py - 24, why, '#e9665a'); SFX('squish', { vol: 0.4 }); if (s.pants <= 0) s.end = { win: false, stars: 0, line: 'Out of pants. It was never flushable.' }; };
  G.update = function (s, dt, I) {
    if (s.bi) { s.t += dt; FX(s, dt); BOSS.step(s, dt, I); return; }
    if (s.boss) { s.inv = Math.max(s.inv, 0); if (s.shots.length < 2 && (I.A || I.Ap) && s.cool <= 0 && s.shots.length) { s.shots.push({ x: s.px, y: s.py - 16 }); s.cool = 0.3; SFX('bead_pop2', { vol: 0.2 }); } }   // boss fight: two blasts in the pipe at once
    const held = s.foes.length === 0 && !s.boss; if (held) { this.startBoss(s); return; }
    if (s.boss && !s.boss.dead) s.foes = [{ x: -999, y: 40, k: 'wipe', pts: 0, hp: 9e9, wob: 0, ghost: 1 }];   // keeps the old "all clear" check quiet while he's alive
    const nd = s.drips.length; up0.call(this, s, dt, I); if (s.boss && s.drips.length > nd && !s.boss.crying) s.drips.length = nd;   // nobody drips but him
    if (s.end || !s.boss) return; const B = s.boss; s.foes = s.foes.filter(f => !f.ghost);
    if (B.dead) { B.dead += dt; for (const q of B.L) q.t += dt; if (Math.random() < dt * 9) { const q = B.L[0]; PUFF(s, q.x + (Math.random() - 0.5) * 60, q.y + (Math.random() - 0.5) * 40, '#f4efe2', 8, 90); } if (B.dead > 1.7) { BOSS.flag('unflushable'); s.end = { win: true, stars: stars3(s.hits === 0, s.pants > 1), line: `THE UNFLUSHABLE has been flushed. Score ${s.score + 2000 + s.pants * 100}.` }; SFX('flush_big'); } else s.foes = [{ x: -999, y: 40, k: 'wipe', pts: 0, hp: 9e9, wob: 0, ghost: 1 }]; return; }
    for (const d of s.drips) if (d.vx) d.x += d.vx * dt;
    B.crying = false; const k = [0.85, 1, 1.18][s.diff] * (B.split ? 1.15 : 1), alive = B.L.filter(q => q.hp > 0);
    for (const q of alive) { q.t += dt; q.fl = Math.max(0, q.fl - dt); const home = q.home || 86;
      if (q.st === 'in') { q.y += (home - q.y) * Math.min(1, dt * 3.4); if (Math.abs(q.y - home) < 2) q.st = 'drift'; continue; }
      if (q.st === 'drift') { q.x += q.dir * 74 * k * (B.split ? 1.3 : 1) * dt; q.y += (home + Math.sin(q.t * 2.3 + q.ph) * 13 - q.y) * Math.min(1, dt * 5); const m = q.sz * 0.42; if (q.x < m) { q.x = m; q.dir = 1; } if (q.x > W - m) { q.x = W - m; q.dir = -1; }
        q.atk -= dt; if (q.atk <= 0) { const r = s.rnd(), low = q.hp / q.max < 0.6; if (q.half) q.st = r < 0.72 ? 'cry' : 'aim'; else q.st = !q.lastA ? 'roll' : r < 0.4 ? 'cry' : r < 0.74 ? 'roll' : 'aim'; if (q.st === q.lastA && r < 0.8) q.st = q.st === 'cry' ? (q.half ? 'aim' : 'roll') : 'cry'; q.lastA = q.st; q.at = 0; q.n = 0; if (q.st === 'aim') SFX('boss_growl', { vol: 0.4, rate: 1.4 });
          if (q.st === 'roll') { const n = [2, 3, 3][s.diff], cols = [48, 144, 240, 336, 432], safe = Math.floor(s.rnd() * 5), near = Math.round((s.px - 48) / 96); const pickC = [near, ...cols.map((_, i) => i).sort(() => s.rnd() - 0.5)].filter((c, i, A) => c >= 0 && c < 5 && A.indexOf(c) === i && (c !== safe || c === near)).slice(0, n); for (const c of pickC) s.sheets.push({ x: cols[c], w: 58, t: 0, len: 0 }); SFX('ut_mystery', { vol: 0.0 }); } } }
      else if (q.st === 'cry') { B.crying = true; q.at += dt; const N = q.half ? 4 : 6 + s.diff; if (q.at > 0.35 && q.n < N && q.at > 0.35 + q.n * 0.14) { const a = (q.n / (N - 1) - 0.5) * 1.5 + (s.rnd() - 0.5) * 0.12; s.drips.push({ x: q.x + a * 26, y: q.y + q.sz * 0.3, v: (92 + s.diff * 10) * k, vx: a * 86 }); q.n++; SFX('bead_drop', { vol: 0.25, rate: 1.2 }); } if (q.at > 0.35 + N * 0.14 + 0.3) { q.st = 'drift'; q.atk = (1.5 + s.rnd() * 0.8) / k; } }
      else if (q.st === 'roll') { q.at += dt; if (q.at > 1.7) { q.st = 'drift'; q.atk = (1.4 + s.rnd() * 0.7) / k; } }
      else if (q.st === 'aim') { q.at += dt; q.x += Math.sin(q.t * 60) * 1.4; q.x += Math.sign(s.px - q.x) * Math.min(Math.abs(s.px - q.x), 60 * dt); if (q.at > 0.8) { q.st = 'swoop'; q.at = 0; q.x0 = q.x; q.tx = clamp(s.px, 40, W - 40); } }
      else if (q.st === 'swoop') { q.at += dt / (1.15 / k); const u = Math.min(1, q.at), dn = Math.sin(u * Math.PI); q.x = lerp(q.x0, q.x0 + (q.tx - q.x0) * 2, u); q.x = clamp(q.x, 30, W - 30); q.y = home + dn * (206 - home); if (dn > 0.86 && Math.abs(q.x - s.px) < q.sz * 0.27 + 6) this.hurtBoss(s, 'SMOTHERED'); if (u >= 1) { q.st = 'drift'; q.atk = 1.4 / k; } }
      for (const b of s.shots) if (b.y > -50 && Math.abs(b.x - q.x) < q.sz * 0.33 && Math.abs(b.y - q.y) < q.sz * 0.3) { b.y = -99; q.hp--; q.fl = 0.14; s.score += 25; PUFF(s, b.x, b.y < 0 ? q.y + q.sz * 0.25 : b.y, '#f4efe2', 6, 70); SFX('squish', { vol: 0.28, rate: 1.25 }); }
      if (!q.half && q.hp <= q.max * 0.45) { B.split = true; const hh = Math.max(3, Math.ceil(q.max * 0.24)); BOSS.boom(s, q.x, q.y, ['#f4efe2', '#d9d2c2'], 6); POP(s, q.x, q.y - 44, 'R I I I P', '#f7c418'); SFX('boss_growl', { vol: 0.7, rate: 1.5 }); q.hp = 0; B.base = 0;
        for (const d of [-1, 1]) B.L.push({ x: q.x + d * 36, y: q.y, hp: hh, max: hh, sz: 66, t: q.t, atk: 1 + (d > 0 ? 0.9 : 0), st: 'drift', ph: d * 1.6, dir: d, fl: 0.2, half: true, home: d > 0 ? 62 : 104 }); break; }
      else if (q.half && q.hp <= 0) { BOSS.boom(s, q.x, q.y, ['#f4efe2', '#9fd1ff'], 4); POP(s, q.x, q.y - 20, 'GONE!', '#7dffb0'); const o = B.L.find(z => z.half && z.hp > 0); if (o) o.atk = Math.min(o.atk, 0.5); else { s.slowmo = 0.6; B.dead = 0.01; B.L = [q]; s.shake = 0.7; s.drips = []; s.sheets = []; SFX('ut_win', { vol: 0.8 }); s.foes = [{ x: -999, y: 40, k: 'wipe', pts: 0, hp: 9e9, wob: 0, ghost: 1 }]; return; } } }
    for (const z of s.sheets) { z.t += dt; if (z.t > 0.95 && z.len < 256) { if (!z.len) { SFX('metal_knock', { vol: 0.25, rate: 0.7 }); } z.len = Math.min(256, z.len + 900 * dt); } if (z.len > 215 && z.t < 1.6 && Math.abs(s.px - z.x) < z.w / 2 + 3) this.hurtBoss(s, 'WRAPPED UP'); }
    s.sheets = s.sheets.filter(z => z.t < 1.95); s.foes = [{ x: -999, y: 40, k: 'wipe', pts: 0, hp: 9e9, wob: 0, ghost: 1 }]; };
  G.draw = function (s) {
    const f0 = s.foes; if (s.boss) s.foes = []; draw0.call(this, s); s.foes = f0; const B = s.boss; if (!B) return;
    for (const z of s.sheets) { const warn = z.t < 0.95; if (warn) { g.fillStyle = `rgba(233,102,90,${0.10 + 0.14 * (Math.floor(z.t * 9) % 2)})`; g.fillRect(z.x - z.w / 2, 16, z.w, H - 16); for (let i = 0; i < 3; i++) T('▼', z.x, 60 + i * 26 + (z.t * 40) % 26, '#e9665a', 8, 'center'); continue; }
      const a = z.t > 1.6 ? Math.max(0, 1 - (z.t - 1.6) / 0.35) : 1; g.globalAlpha = a; R(z.x - z.w / 2, 16, z.w, z.len, '#efe9da'); R(z.x - z.w / 2, 16, 3, z.len, '#fffdf4'); R(z.x + z.w / 2 - 4, 16, 4, z.len, '#c9c1ae'); for (let y = 30; y < 16 + z.len; y += 24) { R(z.x - z.w / 2, y, z.w, 1, '#cfc7b4'); for (let x = -z.w / 2 + 5; x < z.w / 2 - 4; x += 8) R(z.x + x, y + 8 + ((x * 7) % 9 + 9) % 9, 2, 1, '#ddd5c4'); } C(z.x, 16 + z.len, z.w / 2, '#e4dcca'); C(z.x, 16 + z.len, z.w / 5, '#a89878'); g.globalAlpha = 1; }
    const im = MG('boss_wipe'); for (const q of B.L) { if (q.hp <= 0 && !B.dead) continue; const f = B.dead ? 7 : q.fl > 0 ? 6 : q.st === 'cry' ? 2 : q.st === 'aim' || q.st === 'swoop' ? 6 : [0, 1, 3, 5][Math.floor(q.t * 5) % 4], a = B.dead ? Math.max(0, 1 - B.dead / 1.6) : 1;
      if (q.st === 'swoop' || q.st === 'aim') { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(q.x, 250, q.sz * 0.3, 4, 0, 0, 7); g.fill(); }
      BOSS.frame(im, f, q.x, q.y + q.sz / 2 + (B.dead ? B.dead * 30 : 0), q.sz, q.dir > 0, a, 1 + Math.sin(q.t * 4) * 0.03); if (q.fl > 0) { g.save(); g.globalCompositeOperation = 'lighter'; BOSS.frame(im, f, q.x, q.y + q.sz / 2, q.sz, q.dir > 0, 0.6); g.restore(); } }
    if (!B.dead && !s.bi) { const tot = B.L.reduce((a, q) => a + Math.max(0, q.hp), 0), fake = B.split ? tot / (2 * Math.max(3, Math.ceil(B.max * 0.24))) * 0.45 : tot / B.max; BOSS.bar(s, B.split ? 'THE UNFLUSHABLE (BOTH OF HIM)' : 'THE UNFLUSHABLE', fake * 20, 20, 21); }
    DRAWFX(s); BOSS.draw(s); };
}

/* ===================== BIG GREASY (Grease Bobble) ===================== */
{ const G = GAMES.find(q => q.id === 'bubble'), init0 = G.init, up0 = G.update, draw0 = G.draw, FL = 226;
  G.how = [...G.how.slice(0, 3), 'Dodge hot grease, flying pans, and the fryers at the ends. Pop every blob and BIG GREASY climbs out of the trap: hit him with 3 bubbles, then run in and POP him.'];
  G.init = function (s) { init0.call(this, s); s.big = null; s.waves = []; s.bg = []; };
  G.hurtBig = function (s, why, dir) { if (s.inv > 0) return; s.pants--; s.inv = 2; s.shake = 0.35; s.vx = (dir || -s.face) * 240; s.vy = -210; s.on = false; PUFF(s, s.px, s.py - 16, '#d9a23a', 12); POP(s, s.px, s.py - 40, why, '#e9665a'); SFX('squish'); if (s.pants <= 0) s.end = { win: false, stars: 0, line: 'Out of clean pants. BIG GREASY wins the kitchen.' }; };
  G.update = function (s, dt, I) {
    if (s.beads) return up0.call(this, s, dt, I);
    if (s.bi) { s.t += dt; s.TIME += dt; FX(s, dt); BOSS.step(s, dt, I); return; }
    if (!s.big) { const alive = s.foes.filter(f => f.st !== 'gone').length; if (alive === 1 || alive === 0) { const keep = s.end; up0.call(this, s, dt, I); if (s.end && s.end.win && !keep) { s.end = null; const hp = [3, 4, 5][s.diff]; s.big = { x: 240, y: -10, vx: 0, vy: 0, hp, max: hp, foam: 0, st: 'fall', t: 0, w: 1.2, fl: 0, dir: s.px < 240 ? -1 : 1 }; s.pans = []; s.drips = []; s.bubs = []; s.t0 = s.t; if (s.pants < s.pantsMax) { s.pants++; POP(s, s.px, s.py - 40, '+1 PANTS', '#7dffb0'); } BOSS.intro(s, 'BIG GREASY', 'Eleven years of fryer oil. Never pumped.', 'boss_grease', '#f2b23a'); s.bi.fr = 2; } } else up0.call(this, s, dt, I); return; }
    const B = s.big; s.TIME += dt; s.nextDrip = Math.max(s.nextDrip, 1); s.nextPan = 9; s.nextSpawn = 99; for (const f of s.fryers) { f.t = Math.max(f.t, 2); }
    if (!s.foes.some(f => f.st !== 'gone')) s.foes.push({ x: -500, y: 0, vx: 0, vy: 0, st: 'ghost', t: 0, kind: 'grease' });
    if (s.cd > 0) s.cd = Math.max(0, s.cd - dt * 0.7);   // you blow faster when it's him
    up0.call(this, s, dt, I); s.foes = s.foes.filter(f => f.st !== 'ghost'); if (s.end) { if (s.end.win) s.end = null; else return; }
    const H2 = this.bh(B), hw = H2 * 0.52, rage = 1 + (1 - B.hp / B.max) * 0.65; B.t += dt; B.fl = Math.max(0, B.fl - dt); B.hit = Math.max(0, (B.hit || 0) - dt);
    if (B.dead) { B.dead += dt; if (Math.random() < dt * 14) PUFF(s, B.x + (Math.random() - 0.5) * 80, B.y - Math.random() * 60, '#f2b23a', 7, 120); if (B.dead > 1.8) { BOSS.flag('biggreasy'); s.end = { win: true, stars: stars3(s.pants === s.pantsMax && s.t0 < 45, s.pants >= s.pantsMax - 1), line: `BIG GREASY is down the drain. Trap room cleared in ${Math.round(s.t)}s.` }; } return; }
    const land = () => { s.shake = 0.4; SFX('splash', { vol: 0.5, rate: 0.7 }); s.waves.push({ x: B.x - hw * 0.8, d: -1, l: 170 }, { x: B.x + hw * 0.8, d: 1, l: 170 }); PUFF(s, B.x - hw, FL, '#d9a23a', 8, 90); PUFF(s, B.x + hw, FL, '#d9a23a', 8, 90); };
    if (B.st === 'fall') { B.vy += 900 * dt; B.y += B.vy * dt; if (B.y >= FL) { B.y = FL; B.vy = 0; land(); B.st = 'idle'; B.w = 1; } }
    else if (B.st === 'idle') { B.dir = Math.sign(s.px - B.x) || 1; B.x += B.dir * 24 * rage * dt; B.w -= dt * rage; if (B.w <= 0) { const r = s.rnd(); B.st = s.py < 190 && r < 0.62 ? 'spitup' : r < 0.6 ? 'crouch' : r < 0.85 ? 'spitup' : 'slide'; B.t = 0; B.n = 0; if (B.st === 'slide') SFX('boss_growl', { vol: 0.5, rate: 1.2 }); } }
    else if (B.st === 'crouch') { if (B.t > 0.55) { B.st = 'jump'; const T0 = 0.95 / Math.sqrt(rage), tx = clamp(s.px, 60, W - 60); B.vx = (tx - B.x) / T0; B.vy = -470 * T0 / 1; B.g = 940; SFX('bubble', { vol: 0.5, rate: 0.7 }); } }
    else if (B.st === 'jump') { B.vy += B.g * dt; B.x += B.vx * dt; B.y += B.vy * dt; if (B.y >= FL && B.vy > 0) { B.y = FL; B.vy = B.vx = 0; land(); B.st = 'idle'; B.w = 1.1 + s.rnd() * 0.6; if (B.hp <= B.max / 2 && s.foes.filter(f => f.st !== 'gone').length < 2) s.foes.push({ x: B.x + (s.rnd() < 0.5 ? -40 : 40), y: FL, vx: 40 * (s.rnd() < 0.5 ? -1 : 1), vy: -220, st: 'walk', t: 0, angry: false, kind: 'grease', mini: 1 }); } }
    else if (B.st === 'spitup') { const N = 2 + (B.hp <= B.max / 2 ? 1 : 0) + s.diff; if (B.t > 0.45 + B.n * 0.28 && B.n < N) { B.n++; const T0 = 0.9, tx = s.px + (s.rnd() - 0.5) * 70; s.bg.push({ x: B.x, y: B.y - H2 * 0.7, vx: (tx - B.x) / T0, vy: (s.py - 12 - (B.y - H2 * 0.7)) / T0 - 0.5 * 700 * T0 }); SFX('bead_drop', { vol: 0.5, rate: 0.7 }); } if (B.t > 0.9 + N * 0.28) { B.st = 'idle'; B.w = 1 + s.rnd() * 0.5; } }
    else if (B.st === 'slide') { if (B.t < 0.6) { B.x += Math.sin(B.t * 70) * 1.2; } else { B.x += B.dir * 250 * rage * dt; if (B.x < hw || B.x > W - hw || B.t > 2) { s.shake = 0.35; SFX('metal_clunk', { vol: 0.6 }); B.st = 'idle'; B.w = 1.5; } } }
    else if (B.st === 'foam') { B.left -= dt; B.y += (FL - 26 + Math.sin(B.t * 3) * 4 - B.y) * Math.min(1, dt * 4); if (Math.hypot(B.x - s.px, (B.y - H2 / 2) - (s.py - 12)) < hw + 16) { B.hp--; B.foam = 0; B.hit = 0.9; s.score = (s.score || 0) + 500; BOSS.boom(s, B.x, B.y - H2 / 2, ['#f2b23a', '#9fd1ff', '#fff'], 7); POP(s, B.x, B.y - H2 - 10, ['POP!', 'CHUNK OFF!', 'TAKE THAT!'][B.hp % 3], '#7dffb0'); SFX('bead_chain', { vol: 0.8 }); s.vx = (s.px < B.x ? -1 : 1) * 230; s.vy = -230; s.on = false; s.inv = Math.max(s.inv, 1.6);
        if (B.hp <= 0) { s.slowmo = 0.6; B.dead = 0.01; B.st = 'dead'; s.waves = []; s.bg = []; for (const f of s.foes) f.st = 'gone'; s.shake = 0.8; SFX('ut_win', { vol: 0.8 }); return; } B.st = 'fall'; B.vy = -120; B.w = 1; s.loot.push({ x: B.x, y: B.y - 20, vy: -90, kind: 'soap' }); }
      else if (B.left <= 0) { B.foam = 0; B.st = 'fall'; B.vy = 0; POP(s, B.x, B.y - H2, 'HE SHOOK IT OFF!', '#e9665a'); } }
    B.x = clamp(B.x, hw, W - hw);
    if (B.st !== 'foam' && B.hit <= 0) for (const b of s.bubs) if (!b.dead && !b.foe && Math.abs(b.x - B.x) < hw + 6 && b.y > B.y - H2 - 6 && b.y < B.y + 4) { b.dead = true; B.foam++; B.fl = 0.15; POP(s, b.x, b.y - 8, B.foam >= 3 ? 'FOAMED! POP HIM!' : `${B.foam}/3`, '#9fd1ff'); SFX('bead_pop' + (1 + B.foam), { vol: 0.5 }); if (B.foam >= 3) { B.st = 'foam'; B.left = [4.5, 3.8, 3.2][s.diff]; B.t = 0; B.vx = B.vy = 0; } }
    s.bubs = s.bubs.filter(b => !b.dead);
    if (B.st !== 'foam' && B.hit <= 0 && Math.abs(B.x - s.px) < hw * 0.78 + 6 && s.py > B.y - H2 * 0.78 && s.py - 22 < B.y) this.hurtBig(s, 'GREASED!', Math.sign(s.px - B.x) || 1);
    for (const w of s.waves) { w.x += w.d * 170 * dt; w.l -= 170 * dt; if (s.py > FL - 9 && Math.abs(w.x - s.px) < 12) this.hurtBig(s, 'SPLASHED!', w.d); } s.waves = s.waves.filter(w => w.l > 0 && w.x > -20 && w.x < W + 20);
    for (const o of s.bg) { o.vy += 700 * dt; o.x += o.vx * dt; o.y += o.vy * dt; if (Math.abs(o.x - s.px) < 11 && Math.abs(o.y - (s.py - 12)) < 15) { o.dead = 1; this.hurtBig(s, 'HOT GREASE!'); } if (o.y > FL) { o.dead = 1; PUFF(s, o.x, FL, '#d9a23a', 6, 50); } } s.bg = s.bg.filter(o => !o.dead); };
  G.bh = B => 56 + 40 * (B.hp / B.max);   // he gets smaller every time you pop a piece off
  G.draw = function (s) { draw0.call(this, s); const B = s.big; if (!B) return; const H2 = this.bh(B), im = MG('boss_grease'), crouch = B.st === 'crouch' ? 0.8 : B.st === 'jump' ? 1.12 : 1 + Math.sin(B.t * 5) * 0.03;
    for (const w of s.waves) { const h = 9 + Math.sin(w.x) * 2; g.fillStyle = '#c98a22'; g.beginPath(); g.moveTo(w.x - 13, FL); g.quadraticCurveTo(w.x + w.d * 2, FL - h * 1.9, w.x + w.d * 13, FL - 2); g.lineTo(w.x + 13, FL); g.fill(); g.fillStyle = '#ffd98a'; g.fillRect(w.x - 3, FL - h, 5, 2); }
    if (!B.dead || B.dead < 1.7) { g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(B.x, FL + 1, H2 * 0.5 * clamp(1 - (FL - B.y) / 300, 0.4, 1), 4, 0, 0, 7); g.fill();
      if (B.st === 'crouch' || B.st === 'slide' && B.t < 0.6) T('!', B.x, B.y - H2 - 8, '#e9665a', 12, 'center');
      const f = B.dead ? (B.dead < 0.5 ? 6 : 7) : B.hit > 0 || B.st === 'foam' ? 6 : B.st === 'spitup' ? 3 : B.st === 'crouch' ? 4 : B.st === 'jump' || B.st === 'fall' ? 2 : B.st === 'slide' ? 3 : [0, 1, 5][Math.floor(B.t * 4) % 3];
      if (!(B.hit > 0 && Math.floor(s.t * 14) % 2)) BOSS.frame(im, f, B.x, B.y + 2, H2, s.px > B.x, B.dead ? Math.max(0, 1.4 - B.dead) : 1, crouch); if (B.fl > 0) { g.save(); g.globalCompositeOperation = 'lighter'; BOSS.frame(im, f, B.x, B.y + 2, H2, s.px > B.x, 0.5, crouch); g.restore(); } }
    for (let i = 0; i < B.foam * 7 && B.st !== 'foam'; i++) { const a = i * 2.4, r = H2 * 0.34; C(B.x + Math.cos(a) * r * (0.5 + (i % 3) * 0.28), B.y - H2 * 0.42 + Math.sin(a) * r * 0.8, 3 + (i % 3), 'rgba(214,236,255,.75)'); }
    if (B.st === 'foam') { const rr = H2 * 0.68, cy = B.y - H2 / 2, w = Math.sin(s.t * 6) * 2; g.fillStyle = 'rgba(159,209,255,.28)'; g.beginPath(); g.ellipse(B.x, cy, rr + w, rr - w, 0, 0, 7); g.fill(); g.strokeStyle = B.left < 1.2 && Math.floor(s.t * 10) % 2 ? '#e9665a' : '#d6ecff'; g.lineWidth = 2; g.stroke(); C(B.x - rr * 0.45, cy - rr * 0.5, 5, 'rgba(255,255,255,.8)'); T('RUN IN + POP HIM!', B.x, cy - rr - 10, '#7dffb0', 7, 'center'); }
    for (const o of s.bg) { const q = MG('sr_grease_3'); C(o.x, o.y, 5.5, '#c98a22'); C(o.x - 1.5, o.y - 2, 2, '#ffe3a0'); }
    if (!B.dead && !s.bi) BOSS.bar(s, 'BIG GREASY', B.hp, B.max, 21); DRAWFX(s); BOSS.draw(s); };
}

/* ===================== THE FATBERG (Super Ron) ===================== */
const FATBERG = {
  start(s, AR0, AR1) { const hp = [4, 5, 6][s.diff]; s.boss = { x: AR1 + 60, y: SR_GROUND * SR_TILE, vx: 0, vy: 0, hp, max: hp, inv: 0, t: 0, st: 'enter', at: 0, mouth: 0, dir: -1, AR0, AR1 }; s.globs = []; s.rings = []; BOSS.intro(s, 'THE FATBERG', 'Every wipe. Every pan of bacon. Every regret.', 'boss_fat', '#f2b23a'); s.quip('boss', "That's a FATBERG. Stomp the top of him, Ron. Watch out when he glows."); },
  size: B => 62 + 34 * (B.hp / B.max),
  step(s, dt, hurt, jumpHeld) {
    const B = s.boss, p = s.p, GY = SR_GROUND * SR_TILE, A0 = B.AR0, A1 = B.AR1, h = this.size(B), hw = h * 0.5, rage = 1 + (1 - B.hp / B.max) * 0.7; B.t += dt; B.at += dt; B.inv = Math.max(0, B.inv - dt); B.mouth = Math.max(0, B.mouth - dt); p.x = clamp(p.x, A0 + 8, A1 - 6);
    if (B.hp <= 0) { B.dead += dt; if (Math.random() < dt * 16) s.debris.push({ x: B.x + (Math.random() - 0.5) * 70, y: B.y - Math.random() * 60, vx: (Math.random() - 0.5) * 260, vy: -220 - Math.random() * 120, t: 1 }); if (B.dead > 2) { s.bossDone = true; s.boss = null; s.score += 5000; BOSS.flag('fatberg'); } return; }
    const go = st => { B.st = st; B.at = 0; B.n = 0; }, next = () => { const r = Math.random(), far = Math.abs(p.x - B.x) > 150; const L = far ? ['rev', 'rev', 'spit', 'crouch'] : ['crouch', 'crouch', 'rev', 'spit']; if (B.hp <= B.max / 2) L.push('burp'); let q = L[Math.floor(r * L.length)]; if (q === B.lastA) q = L[(L.indexOf(q) + 1 + Math.floor(Math.random() * (L.length - 1))) % L.length]; B.lastA = q; go(q); if (q === 'rev') SFX('boss_growl', { vol: 0.6, rate: 1.1 }); };
    const slam = big => { s.shake = big ? 0.55 : 0.35; SFX('metal_clunk', { vol: 0.5, rate: 0.6 }); s.rings.push({ x: B.x - hw, d: -1, l: 230 }, { x: B.x + hw, d: 1, l: 230 }); };
    if (B.st === 'enter') { B.x += (A1 - 60 - B.x) * Math.min(1, dt * 3); if (B.at > 1) go('think'); }
    else if (B.st === 'think') { B.dir = Math.sign(p.x - B.x) || -1; B.x += B.dir * 26 * rage * dt; if (B.at > 0.9 / rage) next(); }
    else if (B.st === 'rev') { B.dir = B.at < 0.1 ? Math.sign(p.x - B.x) || -1 : B.dir; if (B.at > 0.75) go('charge'); }          // he glows red: don't stomp him now
    else if (B.st === 'charge') { B.x += B.dir * 270 * rage * dt; if (Math.random() < dt * 30) s.debris.push({ x: B.x - B.dir * hw, y: GY - 4, vx: -B.dir * 80, vy: -120, t: 0.5 }); if (B.x < A0 + hw + 4 || B.x > A1 - hw + 10) { B.x = clamp(B.x, A0 + hw + 4, A1 - hw + 10); go('dizzy'); s.shake = 0.5; SFX('metal_clunk', { vol: 0.8 }); s.quip('dizzy', 'He hit the wall. NOW, Ron. On the head.'); } }
    else if (B.st === 'dizzy') { if (B.at > 1.7 / Math.sqrt(rage)) go('think'); }
    else if (B.st === 'crouch') { if (B.at > 0.5) { go('jump'); const T0 = 0.95; B.vx = clamp((p.x - B.x) / T0, -230, 230); B.vy = -430; } }
    else if (B.st === 'jump') { B.vy += 900 * dt; B.x += B.vx * dt; B.y += B.vy * dt; if (B.y >= GY && B.vy > 0) { B.y = GY; B.vy = 0; slam(true); if (B.hp <= B.max / 2 && B.lastA === 'crouch' && !B.twice) { B.twice = true; go('crouch'); } else { B.twice = false; go('think'); } } }
    else if (B.st === 'spit') { const N = B.hp <= B.max / 2 ? 4 : 3; if (B.at > 0.4 + B.n * 0.26 && B.n < N) { B.n++; B.mouth = 0.22; const d = Math.sign(p.x - B.x) || -1, T0 = 0.95; s.globs.push({ x: B.x + d * hw * 0.7, y: B.y - h * 0.55, vx: (p.x + (B.n - 2) * 46 - B.x) / T0, vy: -300 }); SFX('splash', { vol: 0.35, rate: 1.2 }); } if (B.at > 0.8 + N * 0.26) go('think'); }
    else if (B.st === 'burp') { if (B.at > 0.6 && !B.n) { B.n = 1; B.mouth = 0.4; SFX('gurgle', { vol: 0.8 }); if (s.foes.filter(f => !f.dead && f.x > A0 - 20).length < 3) for (const d of [-1, 1]) s.foes.push({ k: 'g', x: clamp(B.x + d * (hw + 14), A0 + 20, A1 - 20), y: GY, vx: d * 38, vy: 0, dead: 0 }); } if (B.at > 1.2) go('think'); }
    B.x = clamp(B.x, A0 + hw * 0.8, A1 + 20);
    const hot = B.st === 'rev' || B.st === 'charge', top = B.y - h * 0.80;
    if (Math.abs(p.x - B.x) < hw * 0.82 && p.y > top - 2 && p.y - 22 < B.y) {
      if (p.vy > 40 && p.y - top < 16 && B.inv <= 0 && !hot) { B.hp--; B.inv = 1.1; p.vy = -400; s.airJump = true; s.score += 1000; s.shake = 0.45; SFX('squish'); s.texts.push({ x: B.x, y: top - 10, txt: '1000', t: 0.9 }); for (let i = 0; i < 9; i++) s.debris.push({ x: B.x + (Math.random() - 0.5) * 50, y: top + 10, vx: (Math.random() - 0.5) * 240, vy: -180 - Math.random() * 120, t: 1 });
        B.y = GY; B.vy = 0; go('think'); if (B.hp === Math.floor(B.max / 2)) { s.items.push({ x: clamp((A0 + A1) / 2, p.x - 90, p.x + 90), y: 150, vx: 0, vy: 0, rise: 0.1 }); s.quip('half', "He's coming apart. And he had an ESPRESSO in there?"); SFX('boss_growl', { vol: 0.8, rate: 1.25 }); }
        if (B.hp <= 0) { s.slowmo = 0.6; B.dead = 0; s.globs = []; s.rings = []; for (const f of s.foes) if (f.x > A0 - 20 && !f.dead) f.dead = 0.01; SFX('ut_win'); s.shake = 0.8; s.quip('bossdown', "You flattened a fatberg with your BOOTS. ...I'll allow it."); } }
      else if (s.inv <= 0 && B.inv <= 0) { hurt(s, false); p.vx = (p.x < B.x ? -1 : 1) * 190; if (hot && p.y - top < 16) s.quip('hot', "Not when he's glowing! He's HOT, Ron!"); } }
    for (const o of s.globs) { o.vy += 700 * dt; o.x += o.vx * dt; o.y += o.vy * dt; if (o.y > GY) { o.dead = true; s.debris.push({ x: o.x, y: GY - 4, vx: -50, vy: -90, t: 0.4 }, { x: o.x, y: GY - 4, vx: 50, vy: -90, t: 0.4 }); } if (!o.dead && s.inv <= 0 && Math.abs(o.x - p.x) < 9 && o.y > p.y - 24 && o.y < p.y) { o.dead = true; hurt(s, false); } } s.globs = s.globs.filter(o => !o.dead);
    for (const q of s.rings) { q.x += q.d * 200 * dt; q.l -= 200 * dt; if (s.inv <= 0 && p.on && Math.abs(q.x - p.x) < 11) hurt(s, false); } s.rings = s.rings.filter(q => q.l > 0 && q.x > A0 - 10 && q.x < A1 + 30);
  },
  draw(s, cam, t) { const B = s.boss, x = B.x - cam, h = this.size(B), GY = SR_GROUND * SR_TILE, im = MG('boss_fat'), hot = B.st === 'rev' || B.st === 'charge';
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, GY, h * 0.52 * clamp(1 - (GY - B.y) / 260, 0.4, 1), 4, 0, 0, 7); g.fill();
    const f = B.hp <= 0 ? (B.dead < 0.6 ? 6 : 7) : B.inv > 0.7 ? 6 : B.mouth > 0 ? 5 : B.st === 'rev' || B.st === 'burp' || B.st === 'enter' ? 4 : B.st === 'charge' || B.st === 'jump' ? 3 : B.st === 'dizzy' ? 1 : [0, 1, 2, 1][Math.floor(t * 4) % 4], sq = B.st === 'crouch' ? 0.78 : B.st === 'jump' ? 1.1 : 1 + Math.sin(t * 5) * 0.025, jx = B.st === 'rev' ? Math.sin(t * 60) * 1.6 : 0;
    if (!(B.inv > 0 && B.hp > 0 && Math.floor(t * 14) % 2)) { BOSS.frame(im, f, x + jx, B.y + 2, h, B.dir > 0, B.hp <= 0 ? Math.max(0, 2 - B.dead) : 1, sq); if (hot) { g.save(); g.globalCompositeOperation = 'lighter'; g.filter = 'sepia(1) saturate(6) hue-rotate(-35deg)'; BOSS.frame(im, f, x + jx, B.y + 2, h, B.dir > 0, 0.35 + 0.2 * Math.sin(t * 18), sq); g.restore(); } }
    if (B.st === 'dizzy') for (let i = 0; i < 4; i++) { const a = t * 5 + i * 1.57; T('✦', x + Math.cos(a) * h * 0.42, B.y - h - 2 + Math.sin(a) * 5, '#f7e27a', 8, 'center'); } if (B.st === 'crouch' || B.st === 'rev') T('!', x, B.y - h - 8, '#e9665a', 12, 'center');
    for (const o of s.globs) { C(o.x - cam, o.y, 5, '#c98a22'); C(o.x - cam - 1.5, o.y - 1.5, 2, '#ffe3a0'); }
    for (const q of s.rings) { const rx = q.x - cam; g.fillStyle = '#b98a4a'; for (let i = 0; i < 4; i++) { const hh = 5 + ((i * 5 + Math.floor(t * 20)) % 4) * 2.4; g.fillRect(rx - 8 + i * 4, GY - hh, 4, hh); } g.fillStyle = '#ffe3a0'; g.fillRect(rx - 6, GY - 9, 3, 2); } },
};

/* ===================== THE RAT KING: his moves, and how you block them ===================== */
const KINGFIGHT = {
  // beats: when each hit lands (seconds). fake: he pulls that one, so blocking early costs you.
  MOVES: [{ n: 'ROYAL CLAW', say: 'He raises one royal claw...', beats: [1.0], m: 1 }, { n: 'TAIL WHIP', say: 'His tail coils up. Two of them!', beats: [0.75, 1.3], m: 0.62 }, { n: 'CROWN TOSS', say: 'He takes off the CROWN. He winds up. SLOWLY...', beats: [1.55], m: 1.25 }, { n: 'CAPE SPIN', say: 'He spins in his cape! Three!', beats: [0.7, 1.1, 1.5], m: 0.5, z: 2 }],
  start(s, b, dmg) { const pool = this.MOVES.filter(q => !q.z || b.ph2), q = pool[Math.floor(s.rnd() * pool.length)]; b.qte = { M: q, dmg, t: -0.35, i: 0, res: [], lock: 0, tot: 0, par: 0 }; b.pose = 4; b.poseT = 9; },
  step(s, b, dt, I) { const Q = b.qte, W2 = 0.16 * (HERO(s).steady > 1 ? 1.2 : 1) * [1.25, 1, 0.85][s.diff], tap = I.Ap || I.Bp || I.ptr.clicked; Q.t += dt; Q.lock = Math.max(0, Q.lock - dt); const at = Q.M.beats[Q.i];
    if (at != null) { const off = Q.t - at; if (tap && Q.lock <= 0 && Q.t > 0) { if (Math.abs(off) <= W2) { const perfect = Math.abs(off) <= W2 * 0.42; Q.res[Q.i] = perfect ? 2 : 1; } else if (off < 0) Q.lock = 0.42; }   // swinging early leaves you open for a beat
      if (Q.res[Q.i] != null || off > W2) { const r = Q.res[Q.i] || 0, d = r === 2 ? 0 : Math.max(1, Math.round(Q.dmg * Q.M.m * (r ? 0.4 : 1))); Q.res[Q.i] = r; b.pose = 5; b.poseT = 0.3; s.guard = r ? 0.6 : 0; if (d) { s.hp = Math.max(0, s.hp - d); Q.tot += d; } if (r === 2) { Q.par++; s.flash = 0.25; SFX('metal_knock', { vol: 0.8 }); } else if (r) SFX('metal_clunk', { vol: 0.5 }); else { s.hits++; SFX('ut_umph', { rate: 0.92 + Math.random() * 0.16 }); TRL.cry(b.F); } s.shake = r === 2 ? 0.12 : r ? 0.2 : 0.42; Q.pop = { t: 0, x: r === 2 ? 'PERFECT!' : r ? `BLOCKED -${d}` : `-${d}`, c: r === 2 ? '#7dffb0' : r ? '#9fd1ff' : '#e9665a' }; Q.i++; Q.lock = 0; setTimeout(() => { if (b.qte) b.pose = 4; }, 180); } }
    if (Q.pop) Q.pop.t += dt;
    if (Q.i >= Q.M.beats.length && Q.t > Q.M.beats[Q.M.beats.length - 1] + 0.75) { b.qte = null; b.pose = 2; b.poseT = 0.5; return Q; } return null; },
  draw(s, b, VX, VY, VW, VH) { const Q = b.qte, cx = VX + VW / 2, cy = VY + VH - 34, W2 = 0.16 * (HERO(s).steady > 1 ? 1.2 : 1) * [1.25, 1, 0.85][s.diff]; R(VX + 14, cy - 34, VW - 28, 14, 'rgba(12,4,4,.88)'); T(Q.t < 0.15 ? Q.M.say : Q.M.n, cx, cy - 26, '#ffb0a0', 6, 'center'); R(cx - 116, cy + 15, 232, 13, 'rgba(10,8,12,.86)');
    const x0 = cx - 110, sp = 150; R(x0 - 6, cy - 15, 232, 30, 'rgba(10,8,12,.86)'); R(x0 - 6, cy - 15, 232, 1, '#f7c418'); const hx = x0 + 34; R(hx - W2 * sp, cy - 12, W2 * sp * 2, 24, 'rgba(159,209,255,.28)'); R(hx - W2 * sp * 0.42, cy - 12, W2 * sp * 0.84, 24, 'rgba(125,255,176,.45)'); R(hx - 0.5, cy - 13, 1, 26, '#fff');
    Q.M.beats.forEach((at, i) => { const x = hx + (at - Q.t) * sp; if (x > x0 + 226 || x < x0 - 4) return; const r = Q.res[i]; g.globalAlpha = r != null ? 0.35 : 1; C(x, cy, 9, '#7a1418'); C(x, cy, 7, r === 2 ? '#7dffb0' : r ? '#9fd1ff' : '#e9464a'); T('♛', x, cy + 0.5, '#ffe08a', 8, 'center'); g.globalAlpha = 1; });
    T(typeof DDTShell !== 'undefined' && DDTShell.mode === 'pad' ? 'Ⓐ WHEN IT HITS THE LINE' : typeof DDTShell !== 'undefined' && DDTShell.mode === 'touch' ? 'TAP THE SCREEN WHEN IT HITS THE LINE' : 'SPACE WHEN IT HITS THE LINE', cx, cy + 21, Q.lock > 0 ? '#e9665a' : '#fff', 5, 'center'); if (Q.lock > 0) T('TOO EARLY', cx, cy + 0.5, '#ff8a7a', 7, 'center');
    if (Q.pop && Q.pop.t < 0.6) T(Q.pop.x, cx, cy - 30 - Q.pop.t * 26, Q.pop.c, 11, 'center'); },
};

/* ===================== BOSS RUSH: all four, back to back, against the clock ===================== */
const BOSSRUSH = {
  LIST: [['bubble', 'BIG GREASY'], ['flush', 'THE UNFLUSHABLE'], ['superron', 'THE FATBERG'], ['crawl', 'THE RAT KING']],
  on: false, i: 0, time: 0, falls: 0,
  best(d) { try { return JSON.parse(localStorage.getItem('ddt_rush_' + d)) || 0; } catch (e) { return 0; } },
  fmt: t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'),
  begin() { this.on = true; this.i = 0; this.time = 0; this.falls = 0; this.go(); },
  go() { cur = GAMES.findIndex(q => q.id === this.LIST[this.i][0]); start(); },
  arm(s) {   // drop straight into the fight
    const id = GAMES[cur].id;
    if (id === 'flush' || id === 'bubble') s.foes = [];
    else if (id === 'superron') { s.p.x = (SR_LEVEL.len - 41) * SR_TILE + 46; s.big = true; }
    else if (id === 'crawl') { s.lvl = 5; s.hpMax = s.hp = 55; s.lives = 0; s.tipped = true; GAMES[cur].ambush(s, TRL.FOES.find(f => f.king)); s.battle.talk = null; BOSS.intro(s, 'THE RAT KING', 'Three hundred generations. One drip.', 'ut_ratking', '#c08adf'); s.bi.king = true; }
  },
  title() { return `BOSS ${this.i + 1} OF ${this.LIST.length}`; },
  done(e) {   // called instead of the normal results
    const G = GAMES[cur]; if (G.leave) G.leave(s); phase = 'result'; showPad();
    const last = e.win && this.i === this.LIST.length - 1, stat = `<p style="text-align:center">TIME ${this.fmt(this.time)}${this.falls ? ' · ' + this.falls + ' RETR' + (this.falls > 1 ? 'IES' : 'Y') : ''}</p>`;
    let h, btn;
    if (last) { const b0 = this.best(diff), nb = !b0 || this.time < b0; if (nb) localStorage.setItem('ddt_rush_' + diff, JSON.stringify(Math.round(this.time * 10) / 10)); BOSS.flag('rush'); SFX('ut_win', { vol: 0.8 });
      h = `<div class="big" style="color:#f7c418">DRAINS: CLEAR</div><p style="text-align:center">Four bosses. One crew. Nobody shook your hand.</p>${stat}<div class="best">${nb ? 'NEW BEST TIME!' : 'BEST ' + this.fmt(b0)}</div>`; btn = '<button class="btn" id="rn">AGAIN</button>'; }
    else if (e.win) { h = `<div class="big" style="color:#7bd65b">${this.LIST[this.i][1]} IS DOWN</div><p style="text-align:center">Next up: ${this.LIST[this.i + 1][1]}.</p>${stat}`; btn = '<button class="btn" id="rn">NEXT BOSS &gt;</button>'; }
    else { this.falls++; h = `<div class="big" style="color:#e9665a">${this.LIST[this.i][1]} WINS</div><p style="text-align:center">Shake it off. You pick up right here.</p>${stat}`; btn = '<button class="btn" id="rn">TRY HIM AGAIN</button>'; }
    $('#resbox').innerHTML = h + `<div class="row">${btn}<button class="btn" id="all">ALL GAMES</button></div>`; screen('result'); const win = e.win;
    $('#rn').onclick = () => { if (last) return this.begin(); if (win) this.i++; this.go(); }; $('#all').onclick = toMenu; $('#rn').focus(); setTimeout(() => DDTShell.check(), 900);
  },
};
{ // the Rat King, on his own: his entrance, and the rush ends the moment he goes down
  const G = GAMES.find(q => q.id === 'crawl'), up0 = G.update, dr0 = G.draw;
  G.update = function (s, dt, I) { if (s.bi && s.bi.king) { s.t += dt; BOSS.step(s, dt, I); return; } up0.call(this, s, dt, I);
    if (BOSSRUSH.on && !s.end && !s.battle) s.end = s.kingDone ? { win: true, stars: 3, line: '' } : { win: false, stars: 0, line: '' }; };
  G.draw = function (s) { dr0.call(this, s); if (s.bi && s.bi.king) BOSS.draw(s); };
}
{ const G = GAMES.find(q => q.id === 'superron'), up0 = G.update;   // in the rush, flattening the Fatberg is the finish line
  G.update = function (s, dt, I) { up0.call(this, s, dt, I); if (BOSSRUSH.on && !s.end && s.bossDone && !s.boss) s.end = { win: true, stars: 3, line: '' }; };
}
