// ai.js — rival drivers and test autopilot: racing line, drifting, item tactics, rubber-band.
function createAIState(kart, rng, options = {}) {
  const stats = kart.driver.stats;
  const laneBias = { player: 0, marigold: -6, foxglove: 7, thistle: -8, cinder: 6, bramble: -2 }[kart.driver.id] ?? 0;
  return {
    lane: options.lane ?? clamp(kart.lat * 0.9 + laneBias * 0.5, -20, 20),
    cornerSkill: options.cornerSkill ?? 0.94,
    driftSkill: options.driftSkill ?? stats.drift,
    shortcutChance: options.shortcutChance ?? stats.shortcut,
    itemUse: options.itemUse ?? stats.itemUse,
    shortcutLap: -999, shortcutCommit: false, shortcutRolled: false,
    itemTimer: -1, lastHeld: null, driftHeld: false, driftTime: 0, avoid: 0,
    rngSeed: (kart.index + 1) * 977,
  };
}
function noise(seed, t) {
  const x = Math.sin(seed * 12.9898 + t * 78.233) * 43758.5453;
  return x - Math.floor(x);
}
function sharpestCurveAhead(track, s, look) {
  const count = track.count;
  const base = Math.round(s * count);
  const steps = Math.max(1, Math.round(look / track.stepLen));
  let worst = 0;
  for (let o = 12; o <= steps + 12; o += 6) {
    const c = track.samples[(base + o) % count].curve;
    if (Math.abs(c) > Math.abs(worst)) worst = c;
  }
  return worst;
}
function computeAIControls(kart, race, dt) {
  const ai = kart.ai;
  const controls = { throttle: 0, brake: 0, steer: 0, drift: false, useItem: false };
  if (!ai || kart.spin > 0 || kart.finished) return controls;
  const track = race.track;
  const rng = race.rng;
  const speedAbs = Math.abs(kart.speed);
  const time = race.raceTime;
  const sc = track.shortcut;
  if (kart.onShortcut) {
    const proj = track.projectShortcut(kart.x, kart.y);
    const uAhead = clamp(proj.u + 0.3, 0.05, 1.0);
    const tx = sc.ax + sc.dx * sc.len * uAhead, ty = sc.ay + sc.dy * sc.len * uAhead;
    controls.steer = clamp(wrapAngle(Math.atan2(ty - kart.y, tx - kart.x) - kart.heading) * 2.6, -1, 1);
    controls.throttle = 1;
    finishItemTactics(kart, race, ai, controls, time);
    return controls;
  }
  const approachStart = sc.sEntry - 0.14, approachEnd = sc.sEntry + 0.06;
  if (kart.s >= approachStart && kart.s <= approachEnd && kart.lap === ai.shortcutLap && ai.shortcutCommit) {
    const tx = sc.ax + sc.dx * sc.len * 0.16, ty = sc.ay + sc.dy * sc.len * 0.16;
    controls.steer = clamp(wrapAngle(Math.atan2(ty - kart.y, tx - kart.x) - kart.heading) * 2.8, -1, 1);
    const top = KART.maxSpeed * kart.driver.stats.speed * kart.rubber;
    controls.throttle = speedAbs < top ? 1 : 0;
    finishItemTactics(kart, race, ai, controls, time);
    return controls;
  }
  if (kart.s >= approachStart && kart.s < sc.sEntry && kart.lap !== ai.shortcutLap && !ai.shortcutRolled) {
    ai.shortcutRolled = true; ai.shortcutLap = kart.lap;
    let chance = ai.shortcutChance;
    if (kart.rank >= 4) chance = Math.min(0.95, chance + 0.15); // back-markers gamble more
    ai.shortcutCommit = rng() < chance;
  }
  if (ai.shortcutLap !== kart.lap && kart.lap > 0) { ai.shortcutLap = kart.lap; ai.shortcutRolled = false; ai.shortcutCommit = false; }
  if (kart.s > approachEnd && kart.s < 0.9) ai.shortcutCommit = false;
  const look = 34 + speedAbs * 0.2;
  const aheadIdx = (kart.trackIdx + Math.max(1, Math.round(look / track.stepLen))) % track.count;
  const p = track.samples[aheadIdx];
  const curveAhead = sharpestCurveAhead(track, kart.s, look + 34);
  const insideBias = clamp(curveAhead * 1150, -9, 15) * ai.cornerSkill;
  const wobble = (noise(ai.rngSeed, time * 0.35) - 0.5) * 5;
  const laneTarget = clamp(ai.lane + insideBias + wobble, -TRACK.offTrackAt + 6, TRACK.offTrackAt - 6);
  let tx = p.x + p.nx * laneTarget, ty = p.y + p.ny * laneTarget;
  const fwdX = Math.cos(kart.heading), fwdY = Math.sin(kart.heading);
  let avoidTarget = 0;
  for (const other of race.karts) {
    if (other === kart) continue;
    const dx = other.x - kart.x, dy = other.y - kart.y;
    const fwd = dx * fwdX + dy * fwdY;
    const side = -dx * fwdY + dy * fwdX; // > 0: other kart is to our right
    if (fwd > -12 && fwd < 62 && Math.abs(side) < 31) {
      const closeness = 1 - Math.max(0, Math.abs(fwd) - 8) / 54;
      const lateral = 1 - Math.abs(side) / 31;
      let dir = side > 0 ? -1 : 1;
      if (Math.abs(side) < 3) dir = ai.lane >= 0 ? -1 : 1;
      avoidTarget += dir * closeness * lateral;
    }
    if (Math.abs(fwd) < 16 && Math.abs(side) < 32) avoidTarget += (side > 0 ? -1 : 1) * 0.6 * (1 - Math.abs(side) / 32);
  }
  avoidTarget = clamp(avoidTarget, -1, 1);
  ai.avoid += (avoidTarget - ai.avoid) * Math.min(1, 8 * dt);
  if (Math.abs(ai.avoid) > 0.02) { const shift = ai.avoid * 26; tx += -fwdY * shift; ty += fwdX * shift; }
  const angleDiff = wrapAngle(Math.atan2(ty - kart.y, tx - kart.x) - kart.heading);
  controls.steer = clamp(angleDiff * 2.4 + (kart.drifting ? kart.driftDir * 0.28 : 0), -1, 1);
  const driver = kart.driver.stats;
  const topSpeed = KART.maxSpeed * driver.speed * kart.rubber;
  const maxCurve = Math.abs(curveAhead);
  let targetSpeed = topSpeed;
  if (maxCurve > 0.0008) {
    const corner = KART.turnRate * 0.92 * (1 / maxCurve) * ai.cornerSkill * (0.9 + 0.1 * driver.turn);
    targetSpeed = Math.min(targetSpeed, corner);
  }
  if (Math.abs(angleDiff) > 0.55) targetSpeed *= 0.72;
  else if (Math.abs(angleDiff) > 0.3) targetSpeed *= 0.86;
  targetSpeed = Math.max(70, targetSpeed);
  if (speedAbs < targetSpeed) controls.throttle = 1;
  else if (speedAbs > targetSpeed * 1.1) controls.brake = 1;
  else controls.throttle = 0.35;
  const wantsDrift = ai.driftSkill > 0.72 && maxCurve > 0.0056 && speedAbs > 118 && Math.abs(angleDiff) > 0.3 && Math.sign(angleDiff) === Math.sign(curveAhead);
  if (kart.drifting) {
    ai.driftTime += dt;
    const bending = Math.abs(angleDiff) > 0.11 || maxCurve > 0.0036;
    const hold = ai.driftTime < 1.9 && (ai.driftTime < 0.85 || bending);
    controls.drift = hold;
    if (!hold) { ai.driftHeld = false; ai.driftTime = 0; controls.drift = false; }
  } else if (wantsDrift && !ai.driftHeld && kart.driftCooldown <= 0) {
    controls.drift = true; ai.driftHeld = true; ai.driftTime = 0;
  } else if (ai.driftTime > 0.4) { ai.driftHeld = false; ai.driftTime = 0; }
  finishItemTactics(kart, race, ai, controls, time);
  return controls;
}
function finishItemTactics(kart, race, ai, controls, time) {
  const held = kart.item.held;
  if (held === null || held === 'roulette') { ai.lastHeld = held; ai.itemTimer = -1; return; }
  if (ai.lastHeld !== held) {
    ai.lastHeld = held;
    const base = held === 'hornet' ? 0.35 : held === 'firefly' ? 0.7 : 0.9;
    ai.itemTimer = (base + race.rng() * 0.8) / Math.max(0.4, ai.itemUse);
  }
  ai.itemTimer -= 1 / 60;
  if (ai.itemTimer > 0) return;
  if (held === 'firefly') {
    if (Math.abs(sharpestCurveAhead(race.track, kart.s, 80)) < 0.006 || ai.itemTimer < -1.2) { controls.useItem = true; ai.lastHeld = null; }
  } else if (held === 'hornet') {
    const order = race.order;
    const pos = order.indexOf(kart);
    const ahead = pos > 0 ? order[pos - 1] : null;
    const dist = ahead ? Math.hypot(ahead.x - kart.x, ahead.y - kart.y) : Infinity;
    if ((ahead && (dist < 300 || kart.lap !== ahead.lap)) || ai.itemTimer < -2.4) { controls.useItem = true; ai.lastHeld = null; }
  } else if (held === 'dewdrop') {
    const order = race.order;
    const pos = order.indexOf(kart);
    const behind = pos < order.length - 1 ? order[pos + 1] : null;
    const threat = behind ? Math.hypot(behind.x - kart.x, behind.y - kart.y) < 140 : false;
    if (threat || ai.itemTimer < -0.7) { controls.useItem = true; ai.lastHeld = null; }
  }
  void time;
}
function rubberBandFor(kart, player, trackLength) {
  if (kart === player) return 1;
  const gapPx = (kart.raceDist - player.raceDist) * trackLength;
  if (gapPx > 0) return 1 - clamp(gapPx / 420, 0, 1) * 0.05;
  return 1 + clamp(-gapPx / 420, 0, 1) * 0.06;
}
