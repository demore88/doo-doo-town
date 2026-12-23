// =====================================================================
// DOO DOO TOWN — real sound effects (assets/sfx/*.mp3).
// Sound effects from https://www.zapsplat.com (attribution required; see CREDITS).
//   DDTSfx.play('flush')             one-shot
//   const h = DDTSfx.loop('drill_loop'); h.stop()
//   DDTSfx.patch(SND)                swap a page's synth beeps for the real thing
// Independent of the music: the ♪ button only turns the music off.
// =====================================================================
const DDTSfx = (() => {
  const NAMES = ['horn_long', 'horn_beep', 'horn_short1', 'horn_short2', 'grunt', 'reel_loop', 'gasp', 'radio_search', 'radio_burst1', 'radio_burst2', 'radio_burst3', 'locator_beep', 'steam_loop', 'stair1', 'stair2', 'stair3', 'stair4', 'bark1', 'bark2', 'bark3', 'bark4', 'bark5', 'jetter_loop', 'boss_growl', 'ice_crack1', 'ice_crack2', 'ice_crack3', 'run_toilet', 'run_tub', 'run_sink', 'probe_dig1', 'probe_dig2', 'probe_dig3', 'metal_knock', 'metal_clunk', 'wrench_crack', 'gag', 'water_splash', 'success_chime', 'ut_carl_find', 'ut_mystery', 'drift_burst', 'ut_umph', 'ut_trap_snap', 'carl_laugh', 'carl_sigh', 'carl_cough', 'carl_scream', 'ut_crawl', 'ut_wedding', 'bead_pop1', 'bead_pop2', 'bead_pop3', 'bead_pop4', 'bead_pop5', 'bead_chain', 'bead_drop', 'ut_levelup', 'ut_get', 'ut_buy', 'ut_knight', 'ut_flee', 'ut_wake', 'ut_win', 'ut_amb_a', 'ut_amb_b', 'ut_battle', 'possum_hiss', 'rat_screech', 'wrench_hit', 'spider', 'alien_ship', 'teleporter', 'inside_alien_ship', 'alien_voice', 'tv_static', 'moose', 'raccoon', 'animal_hit', 'animal_hit_2', 'car_crash', 'squirrel_death_1', 'squirrel_death_2', 'squirrel_death_3', 'deer_glass', 'flush', 'flush_big', 'clog', 'gurgle', 'drain', 'splash', 'squish', 'bubble', 'bubbles_loop', 'drips_loop',
    'drill_loop', 'drill_burst', 'drill_stop', 'door', 'click', 'faucet', 'van_arrive', 'rain_loop', 'van_drive_loop', 'engine_start', 'seatbelt', 'van_door_open', 'van_door_close', 'horn', 'horn_angry', 'phone_ring', 'vm_ping', 'ui_tap', 'ui_select', 'espresso_loop'];
  const VOL = { horn_long: 0.5, horn_beep: 0.5, horn_short1: 0.5, horn_short2: 0.5, grunt: 0.6, reel_loop: 0.4, gasp: 0.6, radio_search: 0.5, radio_burst1: 0.5, radio_burst2: 0.5, radio_burst3: 0.5, locator_beep: 0.5, steam_loop: 0.4, stair1: 0.6, stair2: 0.6, stair3: 0.6, stair4: 0.6, bark1: 0.55, bark2: 0.55, bark3: 0.55, bark4: 0.55, bark5: 0.55, jetter_loop: 0.45, boss_growl: 0.7, ice_crack1: 0.65, ice_crack2: 0.65, ice_crack3: 0.65, run_toilet: 0.5, run_tub: 0.45, run_sink: 0.45, probe_dig1: 0.6, probe_dig2: 0.6, probe_dig3: 0.6, metal_knock: 0.6, metal_clunk: 0.65, wrench_crack: 0.65, gag: 0.6, water_splash: 0.55, success_chime: 0.5, ut_carl_find: 0.6, ut_mystery: 0.55, drift_burst: 0.85, ut_umph: 0.6, ut_trap_snap: 0.55, carl_laugh: 0.5, carl_sigh: 0.55, carl_cough: 0.4, carl_scream: 0.3, ut_crawl: 0.28, ut_wedding: 0.45, bead_pop1: 0.7, bead_pop2: 0.7, bead_pop3: 0.7, bead_pop4: 0.7, bead_pop5: 0.7, bead_chain: 0.75, bead_drop: 0.45, ut_levelup: 0.6, ut_get: 0.6, ut_buy: 0.6, ut_knight: 0.6, ut_flee: 0.6, ut_wake: 0.5, ut_win: 0.6, ut_amb_a: 0.15, ut_amb_b: 0.30, ut_battle: 0.32, possum_hiss: 0.7, rat_screech: 0.7, wrench_hit: 0.85, spider: 0.7, alien_ship: 0.22, inside_alien_ship: 0.16, tv_static: 0.07, teleporter: 0.7, alien_voice: 0.6, moose: 0.95, raccoon: 0.9, animal_hit: 0.9, animal_hit_2: 0.9, car_crash: 0.85, squirrel_death_1: 0.9, squirrel_death_2: 0.9, squirrel_death_3: 0.9, deer_glass: 0.9, flush: 0.8, flush_big: 0.8, clog: 0.7, gurgle: 0.8, drain: 0.7, splash: 0.9, squish: 0.8, bubble: 0.7, bubbles_loop: 0.5, drips_loop: 0.45,
    drill_loop: 0.45, drill_burst: 0.6, drill_stop: 0.6, door: 0.8, click: 0.5, faucet: 0.6, van_arrive: 0.55, rain_loop: 0.45, van_drive_loop: 0.35, engine_start: 0.55, seatbelt: 0.6, van_door_open: 0.7, van_door_close: 0.75, horn: 0.5, horn_angry: 0.5,
    phone_ring: 0.6, vm_ping: 0.6, ui_tap: 0.45, ui_select: 0.5, espresso_loop: 0.04 };
  let root = '';
  try { const s = document.currentScript && document.currentScript.src; if (s) root = s.replace(/js\/sfx\.js.*$/, ''); } catch (e) {}
  let ac = null, out = null, level = (() => { try { return DDTShell.opt('sfx'); } catch (e) { return 1; } })(), quiet = false; const buf = {}, loading = {};
  const muted = () => { try { return localStorage.getItem('ddt_sfx_mute') === '1'; } catch (e) { return false; } };
  function ctx() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = level; out.connect(ac.destination); } catch (e) { return null; } }
    if (ac.state === 'suspended' && !quiet) ac.resume().catch(() => {});
    return ac;
  }
  function get(name) {
    if (buf[name]) return Promise.resolve(buf[name]);
    if (loading[name]) return loading[name];
    if (!ctx()) return Promise.resolve(null);
    return (loading[name] = fetch(`${root}assets/sfx/${name}.mp3`).then(r => r.arrayBuffer()).then(a => new Promise((res, rej) => ac.decodeAudioData(a, res, rej)))
      .then(b => (buf[name] = b)).catch(() => null));
  }
  function start(name, { vol = 1, loop = false, rate = 1, offset = 0, dur = 0 } = {}) {   /* offset/dur: play just a slice of a longer clip */
    const h = { src: null, stopped: false, stop() { this.stopped = true; try { this.src && this.src.stop(); } catch (e) {} }, vol(x) { if (this.g && ac) this.g.gain.setTargetAtTime(this.base * x, ac.currentTime, 0.05); } };   /* vol(): fade a playing sound, e.g. tire screech with the drift */
    if (muted()) return h;
    get(name).then(b => {
      if (!b || h.stopped || !ctx()) return;
      const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = b; s.loop = loop; s.playbackRate.value = rate;
      if (loop) { s.loopStart = 0.05; s.loopEnd = b.duration - 0.05; }
      const gv = (VOL[name] ?? 0.7) * vol; v.gain.value = gv; s.connect(v).connect(out); h.g = v; h.base = VOL[name] ?? 0.7;
      if (dur > 0) { const o = Math.min(offset, Math.max(0, b.duration - dur)), t0 = ac.currentTime; v.gain.setValueAtTime(0, t0); v.gain.linearRampToValueAtTime(gv, t0 + 0.04); v.gain.setValueAtTime(gv, t0 + dur - 0.12); v.gain.linearRampToValueAtTime(0, t0 + dur); s.start(t0, o, dur); }
      else s.start(0, offset); h.src = s;
    });
    return h;
  }
  // warm the cache once the page has had a tap (browsers block audio before that)
  const warm = () => { if (ctx()) NAMES.forEach(get); removeEventListener('pointerdown', warm, true); removeEventListener('keydown', warm, true); };
  addEventListener('pointerdown', warm, true); addEventListener('keydown', warm, true);
  try { if (navigator.userActivation && navigator.userActivation.hasBeenActive) setTimeout(warm, 0); } catch (e) {}

  return {
    gain(v) { level = v; if (out) out.gain.value = v; },
    hush(h) { quiet = !!h; if (ac) (h ? ac.suspend() : ac.resume()).catch(() => {}); },   // the pause menu: every loop and growl holds its breath
    play: (name, o) => start(name, o),
    loop: (name, o) => start(name, { ...(o || {}), loop: true }),
    // swap a story page's synth sounds for recorded ones (keeps the synth for anything not listed)
    patch(SND) {
      if (!SND) return;
      SND.flush = () => start('flush');
      SND.gurgle = () => start('gurgle');
      SND.snag = () => start('drill_stop', { vol: 0.8 });
      const blip = SND.blip; SND.blip = () => { start('click'); };
      SND.splash = () => start('splash');
    },
  };
})();
