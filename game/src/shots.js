// shots.js — deterministic ?shot=grid|race|item|win staging and shared autopilot helpers.
function autopilotOptions(lane = 14) {
  return { lane, cornerSkill: 0.98, driftSkill: 1.0, shortcutChance: 0.85, itemUse: 1.0 };
}
function attachAutopilot(race, lane = 14) {
  race.player.ai = createAIState(race.player, race.rng, autopilotOptions(lane));
  return race.player.ai;
}
function autopilotCountdownControls(race) {
  return { throttle: race.countdownRemaining <= 0.38 ? 1 : 0, brake: 0, steer: 0, drift: false, useItem: false };
}
function runCountdown(race, fx, onEvent) {
  for (let i = 0; i < 300 && race.phase === 'countdown'; i += 1) {
    const ev = race.step(STEP, autopilotCountdownControls(race));
    for (const e of ev) { if (onEvent) onEvent(e); if (fx) fx.emitEvent(e, race); }
    if (fx) fx.update(STEP, race);
  }
}
function prepareRun(game, seed, lane = 14, onEvent = null, useFx = true) {
  const { race, fx } = game;
  race.reset(seed);
  if (fx) fx.reset();
  attachAutopilot(race, lane);
  const startEvents = race.beginCountdown();
  for (const e of startEvents) if (onEvent) onEvent(e);
  runCountdown(race, useFx ? fx : null, onEvent);
}
function rivalsNear(race, radius) {
  const p = race.player;
  let n = 0;
  for (const k of race.karts) if (k !== p && Math.hypot(k.x - p.x, k.y - p.y) < radius) n += 1;
  return n;
}
function nearestRival(race) {
  const p = race.player;
  let d = Infinity;
  for (const k of race.karts) if (k !== p) d = Math.min(d, Math.hypot(k.x - p.x, k.y - p.y));
  return d;
}
function stageShot(name, game) {
  const key = name === 'race' || name === 'item' || name === 'win' ? name : 'grid';
  const { race, fx, track } = game;
  const out = { state: 'countdown', banner: null, toast: null, worldOpts: { warmOverlay: 0 } };
  if (key === 'grid') {
    race.reset(1);
    if (fx) fx.reset();
    race.beginCountdown();
    for (let i = 0; i < 20 && race.phase === 'countdown' && race.countdownRemaining > 2.6; i += 1) {
      race.step(STEP, { throttle: 0, brake: 0, steer: 0, drift: false, useItem: false });
      if (fx) fx.update(STEP, race);
    }
    out.state = 'countdown';
    out.worldOpts = { warmOverlay: 0.35 };
    return out;
  }
  if (key === 'race') {
    const toastBox = { x0: 495, x1: 785, y0: 252, y1: 320 };
    const frameClear = (p, victim) => {
      const z = 1.6, dx = Math.cos(p.heading || 0), dy = Math.sin(p.heading || 0);
      const hw = FIELD.width / (2 * z), hh = FIELD.height / (2 * z);
      const cx = clamp(p.x + dx * 28, hw, FIELD.width - hw);
      const cy = clamp(p.y + dy * 28 + (360 - 420) / z, hh, FIELD.height - hh);
      const sx = (x) => (x - cx) * z + 640, sy = (y) => (y - cy) * z + 360;
      const pBox = { x0: sx(p.x) - 48, x1: sx(p.x) + 48, y0: sy(p.y) - 68, y1: sy(p.y) + 38 };
      const vBox = { x0: sx(victim.x) - 62, x1: sx(victim.x) + 62, y0: sy(victim.y) - 68, y1: sy(victim.y) + 42 };
      const inside = (b) => b.x0 >= 50 && b.x1 <= 1230 && b.y0 >= 70 && b.y1 <= 660;
      const overlaps = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
      return inside(pBox) && inside(vBox) && !overlaps(pBox, toastBox) && !overlaps(vBox, toastBox) && !overlaps(pBox, vBox);
    };
    for (let seed = 1; seed <= 40; seed += 1) {
      prepareRun(game, seed, 14 + (seed % 3) * 2);
      let launchTime = -1, launchHornet = null, hitKart = null, hitTime = -1;
      for (let i = 0; i < Math.floor(55 / STEP) && race.phase === 'racing'; i += 1) {
        const p = race.player, ctl = computeAIControls(p, race, STEP);
        // Player presses E only at a favorable drifting moment while holding a Hornet.
        if (p.item.held === 'hornet' && !p.finished) {
          ctl.useItem = false;
          if (!hitKart && p.drifting && p.driftCharge >= 0.18 && !p.onShortcut && p.surface === 'track') {
            const pos = Math.max(0, race.order.indexOf(p));
            let target = race.order[(pos - 1 + race.order.length) % race.order.length];
            if (!target || target === p) target = race.order.find((k) => k !== p) || null;
            if (target && !target.finished && target.shield <= 0 && target.spin <= 0 && target.invuln <= 0) {
              const d = Math.hypot(target.x - p.x, target.y - p.y);
              if (d > 25 && d < 520) ctl.useItem = true;
            }
          }
        }
        const ev = race.step(STEP, ctl);
        for (const e of ev) {
          if (fx) fx.emitEvent(e, race);
          if (e.type === 'item-use' && e.kart === p && e.item === 'hornet') { launchTime = race.raceTime; launchHornet = null; }
          else if (e.type === 'hornet-launch' && e.kart === p) launchHornet = e.hornet;
          else if (e.type === 'hornet-hit' && e.owner === p && launchTime >= 0) { hitKart = e.kart; hitTime = race.raceTime; }
        }
        if (fx) fx.update(STEP, race);
        if (race.phase !== 'racing') break;
        if (launchTime < 0) continue;
        if (!hitKart && launchHornet && !race.hornets.includes(launchHornet)) { launchTime = -1; launchHornet = null; continue; }
        if (!hitKart) continue;
        const elapsed = race.raceTime - launchTime;
        if (hitKart.finished || hitKart.spin <= 0.4 || elapsed > 1.3 || race.raceTime - hitTime > 1.1) { launchTime = -1; launchHornet = null; hitKart = null; continue; }
        if (p.lap === 1 && p.drifting && p.driftTier >= 1 && p.driftCharge >= 0.70 && elapsed >= 0.3 && !p.onShortcut && p.surface === 'track' && frameClear(p, hitKart)) {
          out.state = 'race';
          out.toast = { kind: 'toast', title: 'HORNET AWAY!', t: elapsed, max: 1.5, accent: '#ffd77a' };
          out.worldOpts = { warmOverlay: 0.15 };
          return out;
        }
      }
    }
    prepareRun(game, 1, 14);
    for (let i = 0; i < Math.floor(30 / STEP) && race.phase === 'racing' && race.player.lap < 1; i += 1) {
      const ev = race.step(STEP, computeAIControls(race.player, race, STEP));
      for (const e of ev) if (fx) fx.emitEvent(e, race);
      if (fx) fx.update(STEP, race);
    }
    out.state = 'race';
    out.worldOpts = { warmOverlay: 0.15 };
    return out;
  }
  if (key === 'item') {
    for (let seed = 1; seed <= 50; seed += 1) {
      prepareRun(game, seed, 12 + (seed % 4) * 2);
      for (let i = 0; i < Math.floor(42 / STEP) && race.phase === 'racing'; i += 1) {
        const ev = race.step(STEP, computeAIControls(race.player, race, STEP));
        for (const e of ev) if (fx) fx.emitEvent(e, race);
        if (fx) fx.update(STEP, race);
        if (race.phase !== 'racing') break;
        const p = race.player;
        if (p.boostTime > 0 && p.boostKind === 'firefly' && rivalsNear(race, 240) >= 1 && !p.onShortcut) {
          for (let k = 0; k < 9 && race.phase === 'racing'; k += 1) {
            const ev2 = race.step(STEP, computeAIControls(race.player, race, STEP));
            for (const e of ev2) if (fx) fx.emitEvent(e, race);
            if (fx) fx.update(STEP, race);
          }
          out.state = 'race';
          out.toast = { kind: 'toast', title: 'FIREFLY BOOST!', t: 0.34, max: 1.6, accent: '#ffd77a' };
          out.worldOpts = { warmOverlay: 0.2 };
          return out;
        }
      }
    }
    out.state = 'race';
    out.toast = { kind: 'toast', title: 'FIREFLY BOOST!', t: 0.34, max: 1.6, accent: '#ffd77a' };
    return out;
  }
  for (let seed = 1; seed <= 60; seed += 1) {
    prepareRun(game, seed, 10 + (seed % 5) * 2, null, false);
    for (let i = 0; i < Math.floor(70 / STEP) && race.phase === 'racing'; i += 1) race.step(STEP, computeAIControls(race.player, race, STEP));
    if (race.phase !== 'player-done') continue;
    const results = race.finishRace();
    if (results.playerRank === 1) {
      if (fx) { fx.reset(); for (let k = 0; k < 90; k += 1) fx.update(STEP, null); }
      out.state = 'results';
      out.worldOpts = { warmOverlay: 1 };
      return out;
    }
  }
  if (race.phase === 'player-done') race.finishRace();
  else if (race.phase === 'racing') {
    for (let i = 0; i < Math.floor(70 / STEP) && race.phase === 'racing'; i += 1) race.step(STEP, computeAIControls(race.player, race, STEP));
    if (race.phase === 'player-done') race.finishRace();
  }
  out.state = race.results ? 'results' : 'race';
  out.worldOpts = { warmOverlay: 1 };
  return out;
}
