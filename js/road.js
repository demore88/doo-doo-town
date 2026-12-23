// =====================================================================
// THE ROAD OUT FRONT — traffic, weather and little living things for every outdoor scene.
//   DDTRoad.strip(g, y, season)          the pavement along the bottom of the picture
//   DDTRoad.back(g, dt)  / .front(g, dt) things behind the crew / cars going by in front of them
// Cars are Matt's side-view sprites (they face right). 480x270 coordinates.
// =====================================================================
const DDTRoad = (() => {
  const ROOT = (() => { try { return document.currentScript.src.replace(/js\/road\.js.*$/, 'assets/'); } catch (e) { return 'assets/'; } })();
  const img = {}, get = (n, p) => { if (!(n in img)) { img[n] = null; const i = new Image(); i.onload = () => { img[n] = i; }; i.src = ROOT + p; } return img[n]; };
  // name, how often, speed, exhaust height. w is the real drawn width, matched to the 144px van.
  const FLEET = [['sedan', 6, 1.1, 104], ['subaru', 8, 1, 108], ['pickup', 8, 1, 126], ['minivan', 5, 0.92, 124], ['hatch', 5, 1.05, 98], ['blackvan', 1.6, 1.25, 124], ['bus', 1.4, 0.72, 232], ['logtruck', 2, 0.8, 268]];
  FLEET.forEach(([n]) => get('car_' + n, `cars/${n}.webp`));
  let last = 0, t = 0;
  const S = {};   // one little world per scene
  const W = 480;
  const pickCar = near => { if (near) { const F2 = FLEET.filter(f => f[3] < 200); return F2[Math.floor(Math.random() * F2.length)]; }  let r = Math.random() * FLEET.reduce((a, f) => a + f[1], 0); for (const f of FLEET) if ((r -= f[1]) <= 0) return f; return FLEET[0]; };
  const world = k => S[k] || (S[k] = { cars: [], next: [0.6 + Math.random() * 2, 2.5 + Math.random() * 3], puffs: [], crit: null, critT: 3 + Math.random() * 9, fall: null });
  const clock = () => { const n = performance.now(); if (n - last > 4) { const d = Math.min(0.05, (n - last) / 1000); last = n; t += window.DDT_PAUSED ? 0 : d; clock.d = window.DDT_PAUSED ? 0 : d; clock.f = (clock.f || 0) + 1; } return clock.d; };
  const PAVE = { winter: ['#4b5563', '#434c59', '#e9f0f7'], late: ['#4a4744', '#423f3d', '#6b5a43'], fall: ['#4c4a4c', '#444245', '#6f7a35'], summer: ['#4c4a4c', '#444245', '#5d7a2c'] };

  function strip(g, y, sea, night) {
    const P = PAVE[sea] || PAVE.summer, h = 270 - y; g.fillStyle = P[0]; g.fillRect(0, y, W, h); g.fillStyle = P[1];
    for (let i = 0; i < 46; i++) g.fillRect((i * 97) % W, y + 3 + (i * 31) % Math.max(4, h - 4), 5 + (i * 7) % 13, 1);
    g.fillStyle = 'rgba(0,0,0,.30)'; g.fillRect(0, y, W, 1);
    g.fillStyle = 'rgba(232,230,220,.82)'; for (let x = 0; x < W; x += 60) g.fillRect(x + (x * 7) % 5, y + 3, 57 - (x * 11) % 9, 1.4);          // worn white edge line
    g.fillStyle = '#d9a032'; for (let x = 0; x < W; x += 80) { g.fillRect(x, 266.4, 77 - (x * 3) % 7, 1.1); g.fillRect(x + 2, 268.6, 76 - (x * 5) % 9, 1.1); }   // double yellow
    if (sea === 'winter') { g.fillStyle = '#dbe5f0'; for (let x = 0; x < W; x += 9) { const b = 3 + (x * 13 % 5); g.fillRect(x, y - b, 9, b + 1.5); } g.fillStyle = '#f7fbff'; for (let x = 0; x < W; x += 9) g.fillRect(x, y - 3 - (x * 13 % 5), 9, 2); g.fillStyle = 'rgba(226,236,246,.32)'; g.fillRect(0, y + 10, W, 3); g.fillRect(0, y + 17, W, 2); }   // the plow berm + tire tracks
    else { g.fillStyle = P[2]; for (let x = 0; x < W; x += 5) { const b = 1 + (x * 17 % 4); g.fillRect(x, y - b, 3, b + 1); } if (sea === 'fall') { const c = ['#c4482a', '#e08a2a', '#ecbc42']; for (let i = 0; i < 22; i++) { g.fillStyle = c[i % 3]; g.fillRect((i * 53) % W, y + 1 + (i * 7) % 6, 2.5, 1.5); } } }
  }
  function car(g, c, sea, night) {
    const im = get('car_' + c.n, `cars/${c.n}.webp`); if (!im) return;
    const w = c.w * c.s, h = w * im.height / im.width, bob = Math.sin(t * 17 + c.ph) * 0.5 * c.s, y = c.y - h + bob;
    g.save(); g.fillStyle = 'rgba(0,0,0,.33)'; g.beginPath(); g.ellipse(c.x, c.y - 1, w * 0.49, 3.2 * c.s, 0, 0, 7); g.fill();
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.translate(c.x, 0); if (c.d < 0) g.scale(-1, 1); g.drawImage(im, -w / 2, y, w, h);
    if (night) { const gr = g.createLinearGradient(w / 2, 0, w / 2 + 120, 0); gr.addColorStop(0, 'rgba(255,240,180,.55)'); gr.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2 - 4, c.y - h * 0.45); g.lineTo(w / 2 + 120, c.y - h * 0.62); g.lineTo(w / 2 + 120, c.y + 3); g.lineTo(w / 2 - 4, c.y - h * 0.3); g.fill(); g.fillStyle = 'rgba(255,60,40,.5)'; g.fillRect(-w / 2 - 3, c.y - h * 0.5, 5, 4); }
    g.restore();
  }
  // lanes: [{ y: wheels, d: +1 right / -1 left, s: size, gap: seconds between cars }]
  function front(g, key, lanes, opt = {}) {
    const dt = clock(), Q = world(key), sea = opt.sea || 'summer';
    lanes.forEach((L, i) => {
      Q.next[i] = (Q.next[i] == null ? 1 : Q.next[i]) - dt * (opt.hold ? 0 : 1);
      if (Q.next[i] <= 0) { const f = pickCar(L.d > 0), sp = (L.v || 150) * f[2] * (0.9 + Math.random() * 0.25), w = f[3] * L.s, back = Q.cars.filter(c => c.lane === i).reduce((a, c) => Math.max(a, L.d > 0 ? -c.x + c.w * c.s / 2 : c.x - W + c.w * c.s / 2), -1e9);
        if (back < -30) { Q.cars.push({ n: f[0], w: f[3], s: L.s, y: L.y, d: L.d, lane: i, v: sp, x: L.d > 0 ? -w / 2 - 20 : W + w / 2 + 20, ph: Math.random() * 6, toot: !opt.quiet && Math.random() < 0.07 }); Q.next[i] = (L.gap || 5) * (0.45 + Math.random() * 1.3); } else Q.next[i] = 0.5; } });
    for (const c of Q.cars) {
      const lead = Q.cars.filter(o => o !== c && o.lane === c.lane && (o.x - c.x) * c.d > 0).sort((a, b) => (a.x - b.x) * c.d)[0];   // no driving through each other
      if (lead && Math.abs(lead.x - c.x) < (lead.w + c.w) * c.s / 2 + 26) c.v = Math.min(c.v, lead.v);
      c.x += c.v * c.d * dt;
      if (c.toot && Math.abs(c.x - W / 2) < 60) { c.toot = false; if (typeof DDTSfx !== 'undefined') DDTSfx.play(['horn_beep', 'horn_short1', 'horn_short2'][Math.floor(Math.random() * 3)], { vol: 0.22 }); }   // somebody who knows Rod
      if (Math.random() < dt * (sea === 'winter' ? 26 : 9)) Q.puffs.push({ x: c.x - c.d * c.w * c.s * 0.48, y: c.y - (sea === 'winter' ? 2 : 5) * c.s, r: sea === 'winter' ? 2.5 : 1.5, vx: c.d * c.v * 0.25, a: sea === 'winter' ? 0.6 : 0.3, w: sea === 'winter' }); }
    Q.cars = Q.cars.filter(c => c.x > -330 && c.x < W + 330);
    for (const p of Q.puffs) { p.x += p.vx * dt; p.y -= 9 * dt; p.r += 7 * dt; p.a -= 0.75 * dt; if (p.a > 0) { g.fillStyle = p.w ? `rgba(238,245,252,${p.a})` : `rgba(180,180,184,${p.a})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); } } Q.puffs = Q.puffs.filter(p => p.a > 0);
    [...Q.cars].sort((a, b) => a.y - b.y).forEach(c => car(g, c, sea, opt.night));
  }
  // ---------- wildlife crossing the yard, now and then ----------
  const CRIT = { turkeys: ['drive/turkey_0.png', 'drive/turkey_1.png', 30, 16, 6, 1], deer: ['drive/deer_0.png', 'drive/deer_1.png', 42, 34, 7, 1], moose: ['drive/moose_0.png', 'drive/moose_1.png', 66, 17, 3, 1], squirrel: ['mg/squirrel_0.png', 'mg/squirrel_1.png', 14, 60, 11, 1], raccoon: ['mg/raccoon_0.png', 'mg/raccoon_1.png', 24, 22, 6, 1] };
  function back(g, key, y, opt = {}) {
    const dt = clock(), Q = world(key + '_b'); Q.critT -= dt;
    if (!Q.crit && Q.critT <= 0) { const names = Object.keys(CRIT), wts = [4, 3, 0.7, 5, 1.5]; let r = Math.random() * wts.reduce((a, b) => a + b, 0), k = 0; while ((r -= wts[k]) > 0) k++; const d = Math.random() < 0.5 ? 1 : -1; Q.crit = { n: names[k], d, x: d > 0 ? -50 : W + 50, stop: 0, y: y + Math.random() * 5 }; Q.critT = 14 + Math.random() * 22; }
    const c = Q.crit; if (!c) return; const K = CRIT[c.n], a = get(c.n + '0', K[0]), b = get(c.n + '1', K[1]); if (!a || !b) return;
    if (c.stop > 0) c.stop -= dt; else { c.x += K[3] * c.d * dt; if (Math.random() < dt * 0.14) c.stop = 0.8 + Math.random() * 1.8; }
    const im = c.stop > 0 ? a : Math.floor(t * K[4]) % 2 ? b : a, h = K[2] * im.height / im.width; g.save(); g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(c.x, c.y, K[2] * 0.4, 2, 0, 0, 7); g.fill(); g.imageSmoothingEnabled = true; g.translate(c.x, 0); if (c.d < 0) g.scale(-1, 1); g.drawImage(im, -K[2] / 2, c.y - h, K[2], h); g.restore();
    if (c.x < -70 || c.x > W + 70) Q.crit = null;
  }
  // ---------- weather: snow in winter, leaves in fall, fluff and birds in summer ----------
  function sky(g, key, sea, n = 1) {
    clock(); const T = t;
    if (sea === 'winter') { for (let i = 0; i < 90 * n; i++) { const z = 0.5 + (i % 3) * 0.45, x = ((i * 97 + Math.sin(T * 0.7 + i) * 12 + T * 9 * z) % 490 + 490) % 490 - 5, y = (i * 53 + T * (16 + 13 * z + i % 7)) % 276 - 4; g.fillStyle = `rgba(255,255,255,${0.45 + z * 0.35})`; g.fillRect(x, y, z, z); } }
    else if (sea === 'fall') { const c = ['#c4482a', '#e08a2a', '#ecbc42', '#a83a22']; for (let i = 0; i < 16 * n; i++) { const x = ((i * 137 + T * (11 + i % 5) + Math.sin(T * 1.6 + i) * 16) % 500 + 500) % 500 - 10, y = (i * 71 + T * (13 + i % 9)) % 260, r = T * 2.4 + i; g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = c[i % 4]; g.fillRect(-1.6, -1 * Math.abs(Math.cos(r)) - 0.3, 3.2, 2 * Math.abs(Math.cos(r)) + 0.6); g.restore(); } }
    else if (sea === 'summer') { g.strokeStyle = 'rgba(40,34,40,.6)'; g.lineWidth = 0.9; for (let i = 0; i < 4; i++) { const x = ((i * 23 + T * 14) % 640) - 60, y = 44 + i * 6 + Math.sin(T + i) * 3, f = Math.sin(T * 7 + i * 2) * 2.4; g.beginPath(); g.moveTo(x - 4, y - f); g.quadraticCurveTo(x - 1.5, y - 1, x, y); g.quadraticCurveTo(x + 1.5, y - 1, x + 4, y - f); g.stroke(); } }
  }
  // smoke out of a chimney or the smoker
  function smoke(g, x, y, s = 1, sea) { clock(); for (let i = 0; i < 9; i++) { const k = ((t * 0.16 + i / 9) % 1), a = Math.sin(k * Math.PI) * 0.34; g.fillStyle = sea === 'winter' ? `rgba(244,248,252,${a})` : `rgba(214,206,200,${a})`; g.beginPath(); g.arc(x + k * 26 * s + Math.sin(k * 7 + i) * 3, y - k * 46 * s, (2 + k * 8) * s, 0, 7); g.fill(); } }
  return { strip, front, back, sky, smoke, FLEET, sea(m) { const n = DDT.seasonPal(m).name; return n === 'winter' || n === 'thaw' ? 'winter' : n === 'early fall' || n === 'fall' ? 'fall' : n === 'mud' || n === 'stick season' ? 'late' : 'summer'; } };
})();
