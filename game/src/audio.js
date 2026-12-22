// audio.js — WebAudio engine note, drift hiss, beeps, chimes, whoosh, thud, bell and fanfare.
function createAudio() {
  let ctx = null, master = null, noiseBuf = null, armed = false, muted = false, engine = null, hiss = null;
  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.2), ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); let s = 1234567;
      for (let i = 0; i < d.length; i += 1) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = (s / 2147483648 - 1) * 0.85; }
    } catch { ctx = null; }
    return ctx;
  }
  function startLoops() {
    if (!ctx || engine) return;
    try {
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; o1.frequency.value = 70; o2.frequency.value = 35;
      f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 1.2; g.gain.value = 0;
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(master); o1.start(); o2.start();
      engine = { o1, o2, f, g };
      const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 1900; band.Q.value = 0.9;
      const hg = ctx.createGain(); hg.gain.value = 0; src.connect(band); band.connect(hg); hg.connect(master); src.start();
      hiss = { band, g: hg };
    } catch { engine = null; hiss = null; }
  }
  function arm() {
    const c = ensure(); if (!c) return;
    try { if (c.state === 'suspended') c.resume().catch(() => {}); if (!armed) { armed = true; startLoops(); } } catch { /* optional */ }
  }
  function toggleMute() {
    muted = !muted;
    try { if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.02); } catch { /* ignore */ }
    return muted;
  }
  function updateEngine(norm, throttle, boosting, drifting, active) {
    if (!ctx || !engine || ctx.state !== 'running') return;
    try {
      const t = ctx.currentTime, base = 58 + norm * 150 + (boosting ? 42 : 0) + throttle * 8;
      engine.o1.frequency.setTargetAtTime(base, t, 0.06); engine.o2.frequency.setTargetAtTime(base * 0.5, t, 0.06);
      engine.f.frequency.setTargetAtTime(380 + norm * 900 + (boosting ? 500 : 0), t, 0.08);
      engine.g.gain.setTargetAtTime(active ? 0.028 + norm * 0.034 + throttle * 0.012 + (boosting ? 0.02 : 0) : 0, t, 0.07);
      if (hiss) { hiss.g.gain.setTargetAtTime(active && drifting ? 0.05 + norm * 0.04 : 0, t, 0.05); hiss.band.frequency.setTargetAtTime(1500 + norm * 900, t, 0.1); }
    } catch { /* ignore */ }
  }
  function tone(freq, at, dur, type, vol, slide = 0) {
    if (!ctx || ctx.state !== 'running' || muted) return;
    try {
      const t0 = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.03);
    } catch { /* ignore */ }
  }
  function noise(at, dur, vol, type, freq, to = 0, q = 1) {
    if (!ctx || ctx.state !== 'running' || muted || !noiseBuf) return;
    try {
      const t0 = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t0);
      if (to) f.frequency.exponentialRampToValueAtTime(to, t0 + dur); f.Q.value = q;
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f); f.connect(g); g.connect(master); s.start(t0); s.stop(t0 + dur + 0.03);
    } catch { /* ignore */ }
  }
  function beep(n) {
    if (n > 0) { tone(520, 0, 0.16, 'square', 0.16); tone(260, 0, 0.16, 'triangle', 0.1); }
    else { tone(880, 0, 0.45, 'square', 0.15); tone(1320, 0, 0.45, 'triangle', 0.11); }
  }
  function chime(kind) {
    if (kind === 'pickup') { tone(784, 0, 0.1, 'triangle', 0.16); tone(1175, 0.07, 0.12, 'triangle', 0.15); tone(1568, 0.15, 0.16, 'triangle', 0.13); }
    else if (kind === 'ready') { tone(1047, 0, 0.12, 'triangle', 0.14); tone(1568, 0.09, 0.2, 'triangle', 0.13); }
    else if (kind === 'tick') tone(1320, 0, 0.035, 'square', 0.035);
    else if (kind === 'position') { tone(660, 0, 0.08, 'triangle', 0.1); tone(880, 0.06, 0.1, 'triangle', 0.09); }
    else if (kind === 'start') { tone(523, 0, 0.14, 'triangle', 0.14); tone(784, 0.12, 0.14, 'triangle', 0.14); tone(1047, 0.24, 0.24, 'triangle', 0.15); }
  }
  function whoosh(p = 1) { noise(0, 0.5, 0.22 * p, 'bandpass', 420, 2400, 0.8); tone(150, 0, 0.42, 'sawtooth', 0.1, 460); tone(300, 0.02, 0.36, 'triangle', 0.08, 760); }
  function thud(strength = 1) { const v = Math.min(1.5, 0.35 + strength * 0.45); tone(150, 0, 0.18, 'sine', 0.28 * v, 45); noise(0, 0.12, 0.15 * v, 'lowpass', 520, 160, 0.8); }
  function spinHit() { thud(1.2); tone(420, 0.02, 0.55, 'sawtooth', 0.12, 140); noise(0, 0.35, 0.12, 'bandpass', 1200, 300, 1.2); }
  function shield(kind) {
    if (kind === 'up') { tone(587, 0, 0.18, 'sine', 0.12, 880); tone(880, 0.08, 0.26, 'triangle', 0.1, 1175); }
    else { noise(0, 0.28, 0.2, 'highpass', 1800, 3200, 0.7); tone(1175, 0, 0.22, 'triangle', 0.16, 1760); tone(1760, 0.04, 0.3, 'sine', 0.12, 2349); }
  }
  function hornet() { tone(900, 0, 0.28, 'sawtooth', 0.11, 320); noise(0, 0.22, 0.12, 'bandpass', 1500, 500, 1.5); }
  function bell(kind) {
    const b = kind === 'fastest' ? 1568 : 1318;
    tone(b, 0, 0.6, 'sine', 0.16); tone(b * 1.5, 0.01, 0.5, 'triangle', 0.1); tone(b * 2, 0.02, 0.4, 'sine', 0.06);
    if (kind === 'fastest') tone(b * 2.5, 0.12, 0.35, 'triangle', 0.08);
  }
  function fanfare(place) {
    if (!ctx || ctx.state !== 'running' || muted) return;
    const gold = place === 1;
    const notes = gold ? [[523, 0], [659, 0.13], [784, 0.26], [1047, 0.4], [1319, 0.62], [1568, 0.62], [1047, 0.86], [1568, 1.08]]
      : place <= 3 ? [[440, 0], [554, 0.14], [659, 0.28], [880, 0.46], [659, 0.74], [784, 0.9]] : [[392, 0], [494, 0.16], [440, 0.34]];
    for (const [f, o] of notes) { tone(f, o, 0.36, 'triangle', 0.16); tone(f / 2, o, 0.34, 'sine', 0.09); if (gold) tone(f * 2, o + 0.01, 0.26, 'square', 0.035); }
    if (gold) noise(0.6, 0.8, 0.07, 'highpass', 3000, 6000, 0.5);
  }
  function handleEvent(e, race) {
    const p = race?.player;
    switch (e.type) {
      case 'countdown': beep(e.n); break;
      case 'go': beep(0); break;
      case 'pickup': if (e.kart === p) chime('pickup'); break;
      case 'roulette-tick': if (e.kart === p) chime('tick'); break;
      case 'item-ready': if (e.kart === p) chime('ready'); break;
      case 'item-use': if (e.kart === p || e.item === 'firefly' || e.item === 'hornet') { if (e.item === 'firefly') whoosh(1.15); else if (e.item === 'dewdrop') shield('up'); else hornet(); } break;
      case 'firefly': if (e.kart === p) whoosh(0.8); break;
      case 'rocket-start': if (e.kart === p) whoosh(0.85); break;
      case 'mini-turbo': if (e.kart === p) whoosh(0.55 + e.tier * 0.15); break;
      case 'bump': if (e.a === p || e.b === p) thud(0.4 + e.strength * 0.6); break;
      case 'spin-out': if (e.kart === p) spinHit(); else thud(0.5); break;
      case 'hornet-hit': if (e.kart === p) spinHit(); break;
      case 'shield-block': if (e.kart === p) shield('block'); break;
      case 'shield-up': if (e.kart === p) shield('up'); break;
      case 'hornet-launch': if (e.kart === p) hornet(); break;
      case 'lap': if (e.kart === p && e.lap < 3) bell('lap'); break;
      case 'fastest-lap': if (e.kart === p) bell('fastest'); break;
      case 'position': if (e.to < e.from) chime('position'); break;
      case 'player-finish': bell('lap'); fanfare(e.place); break;
      case 'reset-to-track': if (e.player) noise(0, 0.25, 0.12, 'bandpass', 800, 300, 1); break;
      default: break;
    }
  }
  return { arm, toggleMute, isMuted: () => muted, updateEngine, handleEvent, chime, fanfare, beep, whoosh, thud, bell };
}
