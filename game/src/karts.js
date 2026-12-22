// karts.js — kart entity, arcade physics, drift charge/mini-turbo, boosts, spin-outs, collisions.
function createKart(driver, index) {
  return {
    index, driver, name: driver.name, tag: driver.tag, number: driver.number, isPlayer: !!driver.isPlayer,
    x: 0, y: 0, heading: 0, slip: 0, speed: 0, vx: 0, vy: 0, steerVisual: 0, brakeLight: 0,
    drifting: false, driftDir: 0, driftCharge: 0, driftTier: 0, driftCooldown: 0,
    boostTime: 0, boostMult: 1, boostKind: null, boostTier: 0, spin: 0, invuln: 0, shield: 0,
    item: { held: null, roulette: 0, result: null, tick: 0, shownIndex: 0 },
    trackIdx: 0, s: 0, prevS: 0, lat: 0, surface: 'track', speedFactor: 1, offTrack: false,
    onShortcut: false, soilD: 0, soilU: 0, curvature: 0,
    lap: 0, raceDist: 0, rank: index + 1, finished: false, finishTime: 0, cp: 0,
    lapTimes: [], lapStart: 0, bestLap: 0, lastLap: 0,
    rubber: 1, stuckTime: 0, wrongTime: 0, wallTime: 0, collideCooldown: 0,
    stats: { drifts: 0, miniTurbos: 0, itemsUsed: 0, hornetsHit: 0, shieldsBlocked: 0, shortcuts: 0, spins: 0 },
  };
}
function placeKartOnGrid(kart, slot) {
  kart.x = slot.x; kart.y = slot.y; kart.heading = slot.heading; kart.slip = 0; kart.speed = 0;
  kart.drifting = false; kart.driftDir = 0; kart.driftCharge = 0; kart.driftTier = 0;
  kart.boostTime = 0; kart.boostMult = 1; kart.boostKind = null; kart.boostTier = 0; kart.spin = 0;
  kart.invuln = 0; kart.shield = 0; kart.onShortcut = false;
  kart.lap = -1; // -1 = on the grid before the first line crossing; 0 = on lap 1
  kart.cp = 0;   // ordered sector checkpoints passed on the current lap (0..3)
  kart.lapTimes = []; kart.lapStart = 0; kart.bestLap = 0; kart.lastLap = 0;
  kart.finished = false; kart.finishTime = 0; kart.rubber = 1; kart.stuckTime = 0; kart.wrongTime = 0;
  kart.wallTime = 0; kart.collideCooldown = 0; kart.trackIdx = slot.idx; kart.s = slot.s; kart.prevS = slot.s;
  kart.lat = slot.lat; kart.surface = 'track'; kart.speedFactor = 1; kart.offTrack = false;
  kart.item = { held: null, roulette: 0, result: null, tick: 0, shownIndex: 0 };
  kart.stats = { drifts: 0, miniTurbos: 0, itemsUsed: 0, hornetsHit: 0, shieldsBlocked: 0, shortcuts: 0, spins: 0 };
}
function addBoost(kart, time, mult, kind, tier = 0) {
  if (kart.boostTime <= 0) { kart.boostTime = time; kart.boostMult = mult; kart.boostKind = kind; kart.boostTier = tier; }
  else if (mult >= kart.boostMult) { kart.boostTime = Math.max(time, kart.boostTime * 0.5); kart.boostMult = mult; kart.boostKind = kind; kart.boostTier = tier; }
  else kart.boostTime = Math.max(kart.boostTime, time);
}
function spinOutKart(kart, events, cause = 'hornet') {
  if (kart.spin > 0) return false;
  kart.spin = KART.spinTime;
  kart.invuln = KART.spinTime + KART.hitInvuln;
  kart.speed *= 0.32; kart.boostTime = 0; kart.boostMult = 1; kart.boostKind = null;
  kart.drifting = false; kart.driftDir = 0; kart.driftCharge = 0; kart.driftTier = 0;
  kart.stats.spins += 1;
  events?.push({ type: 'spin-out', kart, cause });
  return true;
}
function releaseDrift(kart, events) {
  const tier = kart.driftTier;
  kart.drifting = false; kart.driftDir = 0; kart.driftCharge = 0; kart.driftTier = 0; kart.driftCooldown = 0.16;
  if (tier > 0) {
    const boost = DRIFT.boosts[Math.min(tier, DRIFT.boosts.length) - 1];
    addBoost(kart, boost.time, boost.mult, 'drift', tier);
    kart.stats.miniTurbos += 1;
    events?.push({ type: 'mini-turbo', kart, tier });
  }
}
function moveAndLocate(k, dt, track) {
  const travel = k.heading - k.slip;
  k.vx = Math.cos(travel) * k.speed;
  k.vy = Math.sin(travel) * k.speed;
  k.x += k.vx * dt;
  k.y += k.vy * dt;
  track.locate(k);
}
function updateKart(kart, controls, dt, track, events) {
  const k = kart;
  if (k.invuln > 0) k.invuln = Math.max(0, k.invuln - dt);
  if (k.shield > 0) { k.shield = Math.max(0, k.shield - dt); if (k.shield === 0) events?.push({ type: 'shield-end', kart: k }); }
  if (k.driftCooldown > 0) k.driftCooldown = Math.max(0, k.driftCooldown - dt);
  if (k.collideCooldown > 0) k.collideCooldown = Math.max(0, k.collideCooldown - dt);
  if (k.boostTime > 0) {
    k.boostTime = Math.max(0, k.boostTime - dt);
    if (k.boostTime === 0) { k.boostMult = 1; k.boostKind = null; k.boostTier = 0; }
  }
  const steer = clamp(controls.steer || 0, -1, 1);
  const throttle = clamp(controls.throttle || 0, 0, 1);
  const brake = clamp(controls.brake || 0, 0, 1);
  k.steerVisual += (steer - k.steerVisual) * Math.min(1, 14 * dt);
  k.brakeLight = brake;
  if (k.spin > 0) {
    k.brakeLight = 0; k.spin -= dt;
    k.speed = Math.max(0, k.speed - 320 * dt);
    k.heading = wrapAngle(k.heading + 13.5 * dt);
    k.slip *= Math.exp(-8 * dt);
    k.drifting = false; k.driftDir = 0; k.driftCharge = 0; k.driftTier = 0;
    if (k.spin <= 0) { k.spin = 0; k.speed = Math.min(k.speed, KART.maxSpeed * 0.35); k.slip = 0; events?.push({ type: 'spin-end', kart: k }); }
    moveAndLocate(k, dt, track);
    return;
  }
  const speedAbs = Math.abs(k.speed);
  const speedNorm = clamp(speedAbs / KART.maxSpeed, 0, 1);
  if (k.drifting) {
    if (!controls.drift || speedAbs < KART.driftMinSpeed * 0.62) releaseDrift(k, events);
    else {
      k.driftCharge += dt;
      k.driftTier = k.driftCharge >= DRIFT.tiers[2] ? 3 : k.driftCharge >= DRIFT.tiers[1] ? 2 : k.driftCharge >= DRIFT.tiers[0] ? 1 : 0;
    }
  } else if (controls.drift && Math.abs(steer) > 0.3 && speedAbs > KART.driftMinSpeed && k.driftCooldown <= 0) {
    k.drifting = true; k.driftDir = steer > 0 ? 1 : -1; k.driftCharge = 0; k.driftTier = 0;
    k.stats.drifts += 1;
    events?.push({ type: 'drift-start', kart: k });
  }
  const lowSpeed = Math.min(1, speedAbs / 130);
  const steerScale = (KART.lowSpeedSteer + (1 - KART.lowSpeedSteer) * lowSpeed) * (1 - 0.12 * speedNorm);
  const travelSign = k.speed >= 0 ? 1 : -1;
  let angular;
  if (k.drifting) {
    const into = clamp(steer * k.driftDir, -1, 1);
    angular = k.driftDir * KART.driftTurnRate * (0.78 + 0.42 * into) * steerScale * travelSign;
    const targetSlip = k.driftDir * KART.driftSlipMax * (0.85 + 0.15 * Math.max(0, into));
    k.slip += (targetSlip - k.slip) * Math.min(1, KART.driftSlipRate * dt);
  } else {
    const gripPenalty = k.speedFactor < 0.7 ? 0.86 : 1;
    angular = steer * KART.turnRate * steerScale * travelSign * gripPenalty * (k.driver.stats.turn || 1);
    k.slip += (0 - k.slip) * Math.min(1, KART.gripReturn * dt);
  }
  k.heading = wrapAngle(k.heading + angular * dt);
  const driverSpeed = k.driver.stats.speed || 1;
  const boostMult = k.boostTime > 0 ? k.boostMult : 1;
  const surface = k.speedFactor;
  const maxTarget = KART.maxSpeed * driverSpeed * k.rubber * surface * boostMult * (k.drifting ? 0.97 : 1);
  const accel = KART.accel * (k.driver.stats.accel || 1) * surface * (k.boostTime > 0 ? 1.4 : 1);
  if (throttle > 0 && k.speed >= -4) k.speed += accel * throttle * dt;
  else if (brake > 0) {
    if (k.speed > 4) k.speed -= KART.brakeDecel * brake * dt;
    else k.speed -= KART.accel * 0.62 * surface * brake * dt;
  } else k.speed = approach(k.speed, 0, KART.coastDrag * (0.5 + 0.5 * surface) * dt);
  if (k.speed > maxTarget) {
    k.speed = Math.max(maxTarget, k.speed - (k.speed - maxTarget) * Math.min(1, 3.6 * dt) - 22 * dt);
  }
  const reverseCap = KART.reverseMax * surface;
  if (k.speed < -reverseCap) k.speed = -reverseCap;
  moveAndLocate(k, dt, track);
}
function resolveKartCollisions(karts, events) {
  const minDist = KART.radius * 2;
  for (let i = 0; i < karts.length; i += 1) {
    const a = karts[i];
    for (let j = i + 1; j < karts.length; j += 1) {
      const b = karts[j];
      let dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= minDist * minDist) continue;
      let dist = Math.sqrt(d2);
      if (dist < 0.001) { dx = 1; dy = 0; dist = 1; }
      const nx = dx / dist, ny = dy / dist;
      const overlap = minDist - dist;
      a.x -= nx * overlap * 0.5; a.y -= ny * overlap * 0.5;
      b.x += nx * overlap * 0.5; b.y += ny * overlap * 0.5;
      const approachSpeed = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (approachSpeed > 12 && a.collideCooldown <= 0 && b.collideCooldown <= 0 && a.spin <= 0 && b.spin <= 0) {
        const strength = clamp(approachSpeed / 160, 0.2, 1.6);
        a.speed *= 1 - 0.1 * strength;
        b.speed *= 1 - 0.1 * strength;
        const side = Math.sign(nx * Math.sin(a.heading) - ny * Math.cos(a.heading)) || 1;
        a.heading = wrapAngle(a.heading - 0.05 * side * strength);
        b.heading = wrapAngle(b.heading + 0.05 * side * strength);
        a.collideCooldown = 0.14; b.collideCooldown = 0.14;
        events?.push({ type: 'bump', a, b, strength, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      }
    }
  }
}
