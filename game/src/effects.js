// effects.js — drift smoke/sparks/skids, boost embers and streaks, dust, rings, fireflies, shake.
const MAX_PARTICLES = 520, MAX_TRAILS = 300;
function createEffects(seed = 7) {
  const rng = createRandom(seed), fx = {
    particles: [], trails: [], fireflies: [], petals: [], time: 0, shake: 0, shakeX: 0, shakeY: 0, flash: 0, emitTimers: [],
    reset, update, emitEvent, addShake, spawnParticle, burstSparks, ring,
  };
  for (let i = 0; i < 32; i += 1) fx.fireflies.push({ x: 40 + rng() * 1200, y: 90 + rng() * 590, ax: 14 + rng() * 26, ay: 10 + rng() * 20, sx: 0.3 + rng() * 0.7, sy: 0.25 + rng() * 0.55, phase: rng() * 6.283, rate: 0.8 + rng() * 1.4, size: 1.6 + rng() * 1.8 });
  for (let i = 0; i < 20; i += 1) fx.petals.push({ x: rng() * 1280, y: rng() * 720, vx: 6 + rng() * 14, vy: 8 + rng() * 12, rot: rng() * 6.283, vr: (rng() - 0.5) * 1.2, size: 3 + rng() * 2.5, phase: rng() * 6.283, color: [PALETTE.coral, PALETTE.lilac, PALETTE.cream, PALETTE.leafLight][i % 4] });
  for (let i = 0; i < 8; i += 1) fx.emitTimers.push({ smoke: 0, spark: 0, boost: 0, dust: 0, hornet: 0 });
  return fx;
}
function reset() { this.particles.length = 0; this.trails.length = 0; this.time = 0; this.shake = 0; this.shakeX = 0; this.shakeY = 0; this.flash = 0; }
function addShake(v) { this.shake = Math.min(14, Math.max(this.shake, v)); }
function spawnParticle(p) { if (this.particles.length >= MAX_PARTICLES) this.particles.shift(); this.particles.push(p); }
function burstSparks(x, y, n, cols, spd, life) {
  for (let i = 0; i < n; i += 1) {
    const a = Math.random() * 6.283, sp = spd * (0.35 + Math.random() * 0.75), l = life * (0.55 + Math.random() * 0.6);
    this.spawnParticle({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: l, maxLife: l, size: 1.4 + Math.random() * 1.8, color: cols[Math.floor(Math.random() * cols.length)], rot: a, drag: 3.2 });
  }
}
function ring(x, y, color, life, r0, r1) { this.spawnParticle({ kind: 'ring', x, y, vx: 0, vy: 0, life, maxLife: life, r0, r1, color, size: 0 }); }
function emitEvent(e) {
  const me = (k) => k && k.isPlayer;
  switch (e.type) {
    case 'bump':
      if (me(e.a) || me(e.b)) this.addShake(2.2 + e.strength * 3.2);
      this.burstSparks(e.x, e.y, 6 + Math.round(e.strength * 7), ['#fff3d0', '#ffc46b', '#f6e7c8'], 100 + e.strength * 90, 0.32); break;
    case 'spin-out':
      if (me(e.kart)) this.addShake(9);
      this.burstSparks(e.kart.x, e.kart.y, 22, ['#ffd67a', '#ff8a5c', '#fff1cf'], 190, 0.55); this.ring(e.kart.x, e.kart.y, '#ffb35a', 0.45, 18, 46); break;
    case 'hornet-hit':
      if (me(e.kart)) this.addShake(7);
      this.burstSparks(e.x, e.y, 24, ['#ffbe55', '#ff7a4d', '#fff0c8'], 190, 0.55); this.ring(e.x, e.y, '#ffcf7a', 0.5, 14, 46); break;
    case 'shield-block':
      this.addShake(me(e.kart) ? 6 : 3); this.ring(e.x, e.y, '#8ff0ea', 0.55, 10, 58); this.ring(e.x, e.y, '#d8fffb', 0.4, 6, 34);
      this.burstSparks(e.x, e.y, 18, ['#b8faf5', '#7fe3e0', '#ffffff'], 170, 0.5); break;
    case 'shield-up': if (me(e.kart)) this.addShake(1.2); this.ring(e.kart.x, e.kart.y, '#9ff2ec', 0.55, 18, 50); break;
    case 'mini-turbo': {
      const col = DRIFT.tierColors[clamp(e.tier, 1, 3) - 1];
      if (me(e.kart)) this.addShake(2.4);
      this.burstSparks(e.kart.x, e.kart.y, 10 + e.tier * 4, [col, '#fff2cf'], 150, 0.4); this.ring(e.kart.x, e.kart.y, col, 0.32, 12, 34); break;
    }
    case 'firefly': case 'rocket-start':
      if (me(e.kart)) this.addShake(e.type === 'firefly' ? 4 : 3);
      this.burstSparks(e.kart.x, e.kart.y, 24, ['#ffe27a', '#ffb45a', '#fff6d6'], 180, 0.55); this.ring(e.kart.x, e.kart.y, '#ffd67a', 0.36, 14, 38); break;
    case 'pickup': this.burstSparks(e.kart.x, e.kart.y, 10, ['#ffe9a8', '#b9f6c8', '#fff6df'], 95, 0.45); break;
    case 'hornet-launch': this.burstSparks(e.kart.x, e.kart.y, 6, ['#ffbe55', '#fff0c8'], 110, 0.3); break;
    case 'shortcut-enter': if (me(e.kart)) this.ring(e.kart.x, e.kart.y, '#d9b87e', 0.35, 10, 34); break;
    case 'reset-to-track': this.ring(e.kart.x, e.kart.y, '#f3e7cd', 0.5, 8, 40); break;
    default: break;
  }
}
function emitLive(dt, race) {
  const tm = this.emitTimers;
  for (const k of race.karts) {
    const t = tm[k.index], fx = Math.cos(k.heading), fy = Math.sin(k.heading), rx = -fy, ry = fx, v = Math.abs(k.speed);
    const bx = k.x - fx * 12, by = k.y - fy * 12, lx = bx + rx * 10, ly = by + ry * 10, qx = bx - rx * 10, qy = by - ry * 10;
    if (k.drifting && v > 55) {
      t.smoke += dt; t.spark += dt;
      const tier = k.driftTier, sandy = k.surface !== 'track';
      while (t.smoke > 0.05) {
        t.smoke -= 0.05;
        for (const [wx, wy] of [[lx, ly], [qx, qy]]) {
          this.spawnParticle({ kind: 'smoke', x: wx + (Math.random() - 0.5) * 6, y: wy + (Math.random() - 0.5) * 6, vx: -fx * 18 + (Math.random() - 0.5) * 22, vy: -fy * 18 + (Math.random() - 0.5) * 22, life: 0.55 + Math.random() * 0.3, maxLife: 0.8, size: 5 + Math.random() * 4, color: sandy ? '#a98a6a' : '#dfe6e2', drag: 1.6, grow: 16 });
          if (this.trails.length >= MAX_TRAILS) this.trails.shift();
          this.trails.push({ x: wx, y: wy, px: wx - fx * 4.5, py: wy - fy * 4.5, life: 5.5, maxLife: 5.5, alpha: sandy ? 0.3 : 0.52, color: sandy ? '#3b2a1b' : '#2a2118' });
        }
      }
      const sc = tier > 0 ? DRIFT.tierColors[tier - 1] : '#ffe8bf', rate = tier > 0 ? 0.014 - tier * 0.003 : 0.08;
      while (t.spark > rate) {
        t.spark -= rate;
        const [sx, sy] = Math.random() < 0.5 ? [lx, ly] : [qx, qy], a = k.heading + Math.PI + (Math.random() - 0.5) * 1.9, sp = 62 + Math.random() * 110;
        this.spawnParticle({ kind: 'spark', x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.28 + Math.random() * 0.26, maxLife: 0.54, size: 2.8 + tier * 0.55 + Math.random() * 0.8, color: Math.random() < 0.28 ? '#fff4d8' : sc, rot: a, drag: 2.2 });
        if (Math.random() < 0.5) this.spawnParticle({ kind: 'ember', x: sx, y: sy, vx: Math.cos(a) * sp * 0.5, vy: Math.sin(a) * sp * 0.5, life: 0.22 + Math.random() * 0.18, maxLife: 0.4, size: 2.4 + tier * 0.5, color: sc, drag: 2 });
      }
    } else { t.smoke = 0; t.spark = 0; }
    t.brake = (t.brake ?? 0) + dt;
    if (t.brake > 0.045) {
      t.brake = 0;
      if ((k.brakeLight || 0) > 0.5 && v > 80) for (const [wx, wy] of [[lx, ly], [qx, qy]]) {
        if (this.trails.length >= MAX_TRAILS) this.trails.shift();
        this.trails.push({ x: wx, y: wy, px: wx - fx * 4, py: wy - fy * 4, life: 2.2, maxLife: 2.2, alpha: 0.3, color: '#2a2118' });
      }
    }
    if (k.boostTime > 0 && v > 40) {
      t.boost += dt;
      const ff = k.boostKind === 'firefly' || k.boostKind === 'rocket', bc = ff ? (Math.random() < 0.45 ? '#fff2b0' : Math.random() < 0.5 ? '#ffc95a' : '#ff8a3c') : DRIFT.tierColors[clamp(k.boostTier || 1, 1, 3) - 1];
      while (t.boost > 0.016) {
        t.boost -= 0.016;
        const a = k.heading + Math.PI + (Math.random() - 0.5) * 0.9, sp = 70 + Math.random() * 140;
        this.spawnParticle({ kind: 'ember', x: k.x - fx * 22 + (Math.random() - 0.5) * 8, y: k.y - fy * 22 + (Math.random() - 0.5) * 8, vx: Math.cos(a) * sp + fx * k.speed * 0.35, vy: Math.sin(a) * sp + fy * k.speed * 0.35, life: 0.35 + Math.random() * 0.35, maxLife: 0.7, size: 2.6 + Math.random() * 2.8, color: bc, drag: 1.1 });
        if (Math.random() < 0.4) {
          const off = (Math.random() - 0.5) * 26;
          this.spawnParticle({ kind: 'streak', x: k.x - fx * 18 - fy * off * 0.5, y: k.y - fy * 18 + fx * off * 0.5, vx: -fx * 55, vy: -fy * 55, life: 0.24 + Math.random() * 0.14, maxLife: 0.38, len: 16 + Math.random() * 22, dirx: fx, diry: fy, color: ff ? '#ffe09a' : DRIFT.tierColors[clamp(k.boostTier || 1, 1, 3) - 1], size: 2.2 });
        }
      }
    } else t.boost = 0;
    if (k.offTrack && v > 35) {
      t.dust += dt;
      const sandy = k.surface === 'soil' || k.surface === 'soilEdge' || k.surface === 'furrow';
      const cut = k.onShortcut && sandy, interval = cut ? 0.042 : sandy ? 0.06 : 0.075;
      while (t.dust > interval) {
        t.dust -= interval;
        const wx = bx + (Math.random() - 0.5) * (cut ? 22 : 18), wy = by + (Math.random() - 0.5) * (cut ? 22 : 18);
        if (sandy) {
          this.spawnParticle({ kind: 'clod', x: wx, y: wy, vx: -fx * (cut ? 34 : 25) + (Math.random() - 0.5) * (cut ? 55 : 45), vy: -fy * (cut ? 34 : 25) + (Math.random() - 0.5) * (cut ? 55 : 45), life: 0.4 + Math.random() * 0.3, maxLife: 0.7, size: (cut ? 3.2 : 2.2) + Math.random() * (cut ? 3.4 : 2.6), color: cut ? (Math.random() < 0.5 ? '#b08a62' : '#c9a27a') : (Math.random() < 0.5 ? '#6d4e39' : '#4a3527'), rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 8, drag: 2.2 });
          if (cut && Math.random() < 0.6) this.spawnParticle({ kind: 'dust', x: wx, y: wy, vx: -fx * 26 + (Math.random() - 0.5) * 42, vy: -fy * 26 + (Math.random() - 0.5) * 42, life: 0.42 + Math.random() * 0.28, maxLife: 0.7, size: 5 + Math.random() * 4.5, color: Math.random() < 0.5 ? '#b08a62' : '#8a6848', drag: 2, grow: 17 });
        } else this.spawnParticle({ kind: 'dust', x: wx, y: wy, vx: -fx * 20 + (Math.random() - 0.5) * 35, vy: -fy * 20 + (Math.random() - 0.5) * 35, life: 0.45 + Math.random() * 0.3, maxLife: 0.75, size: 4 + Math.random() * 4, color: Math.random() < 0.32 ? '#6f9a55' : '#b7c4a4', drag: 2, grow: 14 });
      }
    } else t.dust = 0;
  }
  for (const h of race.hornets) {
    const t = tm[6]; t.hornet += dt;
    while (t.hornet > 0.02) {
      t.hornet -= 0.02;
      this.spawnParticle({ kind: 'ember', x: h.x + (Math.random() - 0.5) * 10, y: h.y + (Math.random() - 0.5) * 10, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 0.25 + Math.random() * 0.2, maxLife: 0.45, size: 2 + Math.random() * 2, color: Math.random() < 0.5 ? '#ffbe55' : '#fff0c8', drag: 2 });
    }
  }
}
function update(dt, race) {
  this.time += dt;
  if (race) emitLive.call(this, dt, race);
  const ps = this.particles; let w = 0;
  for (let i = 0; i < ps.length; i += 1) {
    const p = ps[i]; p.life -= dt; if (p.life <= 0) continue;
    if (p.kind !== 'ring') {
      const dr = p.drag ? Math.exp(-p.drag * dt) : 1;
      p.vx *= dr; p.vy *= dr; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.grow) p.size += p.grow * dt; if (p.vr) p.rot += p.vr * dt;
    }
    ps[w] = p; w += 1;
  }
  ps.length = w;
  const ts = this.trails; let tw = 0;
  for (let i = 0; i < ts.length; i += 1) { const t = ts[i]; t.life -= dt; if (t.life > 0) { ts[tw] = t; tw += 1; } }
  ts.length = tw;
  for (const f of this.fireflies) f.phase += dt * f.rate;
  for (const p of this.petals) {
    p.x += (p.vx + Math.sin(this.time * 0.7 + p.phase) * 8) * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.x > 1292) p.x = -12;
    if (p.y > 732) { p.y = -12; p.x = (p.x * 7.13) % 1280; }
  }
  if (this.shake > 0) {
    this.shake = Math.max(0, this.shake - dt * (14 + this.shake * 3.2));
    const t = this.time * 54; this.shakeX = Math.sin(t * 1.31) * this.shake; this.shakeY = Math.cos(t * 1.73) * this.shake * 0.85;
  } else { this.shakeX = 0; this.shakeY = 0; }
  if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 3);
}
