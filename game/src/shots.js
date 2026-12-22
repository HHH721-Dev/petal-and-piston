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
    for (let seed = 1; seed <= 40; seed += 1) {
      prepareRun(game, seed, 14 + (seed % 3) * 2);
      for (let i = 0; i < Math.floor(42 / STEP) && race.phase === 'racing'; i += 1) {
        const ev = race.step(STEP, computeAIControls(race.player, race, STEP));
        for (const e of ev) if (fx) fx.emitEvent(e, race);
        if (fx) fx.update(STEP, race);
        if (race.phase !== 'racing') break;
        const p = race.player, held = p.item.held;
        const hasItem = held === 'firefly' || held === 'hornet' || held === 'dewdrop';
        if (p.lap === 1 && hasItem && p.drifting && p.driftTier >= 1 && p.driftCharge >= 0.66 && rivalsNear(race, 195) >= 2 && !p.onShortcut && p.surface === 'track' && nearestRival(race) > 28) {
          out.state = 'race';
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
