// shots.js — deterministic ?shot=grid|race|item|pickup|finish|win staging and shared autopilot helpers.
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
const SHOT_TOAST_BOX = { x0: 495, x1: 785, y0: 252, y1: 320 };
const SHOT_HUD_BOXES = [
  { x0: 0, x1: 316, y0: 0, y1: 100 },     // LAP / POS ticket
  { x0: 984, x1: 1280, y0: 0, y1: 100 },  // ITEM ticket
  { x0: 984, x1: 1280, y0: 100, y1: 364 }, // standings
  { x0: 0, x1: 190, y0: 666, y1: 718 },   // CHASE CAM hint
  { x0: 372, x1: 908, y0: 630, y1: 716 }, // DRIFT / SOIL CUT pill
];
function shotChaseView(race) {
  const p = race.player, z = 1.6, dx = Math.cos(p.heading || 0), dy = Math.sin(p.heading || 0);
  const hw = FIELD.width / (2 * z), hh = FIELD.height / (2 * z);
  return { z, cx: clamp(p.x + dx * 28, hw, FIELD.width - hw), cy: clamp(p.y + dy * 28 + (360 - 420) / z, hh, FIELD.height - hh) };
}
function shotBox(view, x, y, hw, hh) {
  const cx = (x - view.cx) * view.z + 640, cy = (y - view.cy) * view.z + 360;
  return { cx, cy, x0: cx - hw, x1: cx + hw, y0: cy - hh, y1: cy + hh };
}
function shotOverlap(a, b) { return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0; }
function shotBoxClear(box) {
  if (box.x0 < 40 || box.x1 > 1240 || box.y0 < 110 || box.y1 > 640) return false;
  for (const h of SHOT_HUD_BOXES) if (shotOverlap(box, h)) return false;
  return !shotOverlap(box, SHOT_TOAST_BOX);
}
function stageShot(name, game) {
  const key = name === 'race' || name === 'item' || name === 'pickup' || name === 'finish' || name === 'win' ? name : 'grid';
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
    const frameClear = (p, victim) => {
      const view = shotChaseView(race), pBox = shotBox(view, p.x, p.y, 46, 65), vBox = shotBox(view, victim.x, victim.y, 58, 65);
      if (!shotBoxClear(pBox) || !shotBoxClear(vBox)) return false;
      if (shotOverlap({ x0: pBox.x0 - 14, x1: pBox.x1 + 14, y0: pBox.y0 - 14, y1: pBox.y1 + 14 }, vBox)) return false;
      return Math.hypot(pBox.cx - vBox.cx, pBox.cy - vBox.cy) >= 125;
    };
    const tryRace = (seed, lane) => {
      prepareRun(game, seed, lane);
      let launchTime = -1, launchHornet = null, hitKart = null, hitTime = -1, heldSince = -1;
      for (let i = 0; i < Math.floor(55 / STEP) && race.phase === 'racing'; i += 1) {
        const p = race.player, ctl = computeAIControls(p, race, STEP);
        // Player presses E only at a favorable drifting moment while holding a Hornet.
        if (p.item.held === 'hornet' && !p.finished) {
          ctl.useItem = false;
          if (heldSince < 0) heldSince = race.raceTime;
          if (!hitKart && p.drifting && p.driftCharge >= 0.18 && !p.onShortcut && p.surface === 'track') {
            const pos = Math.max(0, race.order.indexOf(p));
            let target = race.order[(pos - 1 + race.order.length) % race.order.length];
            if (!target || target === p) target = race.order.find((k) => k !== p) || null;
            if (target && !target.finished && target.shield <= 0 && target.spin <= 0 && target.invuln <= 0) {
              const d = Math.hypot(target.x - p.x, target.y - p.y);
              if (d > 25 && d < 520) {
                let isolated = true;
                for (const k of race.karts) if (k !== p && k !== target && Math.hypot(k.x - target.x, k.y - target.y) < 130) isolated = false;
                const shieldGo = p.shield > 0;
                const isoGo = isolated && p.driftCharge >= 0.5 && p.rank >= 3;
                const fallback = race.raceTime - heldSince > 7;
                if (shieldGo || isoGo || fallback) ctl.useItem = true;
              }
            }
          }
        } else heldSince = -1;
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
        const p2 = race.player;
        const elapsed = race.raceTime - launchTime;
        if (hitKart.finished || hitKart.spin <= 0.45 || elapsed > 1.3 || race.raceTime - hitTime > 1.05) { launchTime = -1; launchHornet = null; hitKart = null; continue; }
        if (p2.lap === 1 && p2.drifting && p2.driftTier >= 1 && p2.driftCharge >= 0.66 && elapsed >= 0.28 && !p2.onShortcut && p2.surface === 'track' && p2.rank >= 3 && p2.rank <= 6) {
          if ((p2.shield > 0 || p2.item.held === null) && frameClear(p2, hitKart)) {
            out.state = 'race';
            out.toast = { kind: 'toast', title: 'HORNET AWAY!', t: elapsed, max: 1.5, accent: '#ffd77a' };
            out.worldOpts = { warmOverlay: 0.15 };
            return true;
          }
        }
      }
      return false;
    };
    const racePrefs = [[251, 20], [30, 12], [16, 20], [45, 20], [7, 12], [27, 16], [24, 12]];
    for (const [seed, lane] of racePrefs) if (tryRace(seed, lane)) return out;
    for (let seed = 2; seed <= 50; seed += 1) for (const lane of [12, 16, 20]) if (tryRace(seed, lane)) return out;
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
    const tryItem = (seed, lane) => {
      prepareRun(game, seed, lane);
      let fireflyUseT = -1;
      for (let i = 0; i < Math.floor(55 / STEP) && race.phase === 'racing'; i += 1) {
        const p = race.player, ctl = computeAIControls(p, race, STEP);
        // Stage the player's real input: hold a Firefly until the soil shortcut, then fire it.
        if (p.item.held === 'firefly') ctl.useItem = p.onShortcut;
        const ev = race.step(STEP, ctl);
        for (const e of ev) {
          if (fx) fx.emitEvent(e, race);
          if (e.type === 'item-use' && e.kart === p && e.item === 'firefly') fireflyUseT = race.raceTime;
        }
        if (fx) fx.update(STEP, race);
        if (race.phase !== 'racing') break;
        if (fireflyUseT < 0) continue;
        const p2 = race.player, since = race.raceTime - fireflyUseT;
        if (!p2.onShortcut || p2.boostKind !== 'firefly' || p2.boostTime <= 0.45 || since < 0.22 || since > 0.85) continue;
        if (p2.surface !== 'furrow' || p2.soilD > 9 || p2.soilU < 0.2 || p2.soilU > 0.72) continue;
        const pb = shotBox(shotChaseView(race), p2.x, p2.y, 52, 68);
        if (!shotBoxClear(pb)) continue;
        if (pb.cx < 430 || pb.cx > 850 || pb.cy < 330 || pb.cy > 560) continue;
        out.state = 'race';
        out.toast = { kind: 'toast', title: 'FIREFLY BOOST!', t: since, max: 1.6, accent: '#ffd77a' };
        out.worldOpts = { warmOverlay: 0.2 };
        return true;
      }
      return false;
    };
    const itemPrefs = [[29, 14]];
    for (const [seed, lane] of itemPrefs) if (tryItem(seed, lane)) return out;
    for (let seed = 1; seed <= 50; seed += 1) for (const lane of [12, 14, 16, 18]) if (tryItem(seed, lane)) return out;
    out.state = 'race';
    out.toast = { kind: 'toast', title: 'FIREFLY BOOST!', t: 0.34, max: 1.6, accent: '#ffd77a' };
    return out;
  }
  if (key === 'pickup') {
    const tryPickup = (seed, lane) => {
      prepareRun(game, seed, lane);
      let pickedAt = -1;
      for (let i = 0; i < Math.floor(55 / STEP) && race.phase === 'racing'; i += 1) {
        const p = race.player, ctl = computeAIControls(p, race, STEP);
        ctl.useItem = false;
        const ev = race.step(STEP, ctl);
        for (const e of ev) {
          if (fx) fx.emitEvent(e, race);
          if (e.type === 'pickup' && e.kart === p) pickedAt = race.raceTime;
        }
        if (fx) fx.update(STEP, race);
        if (race.phase !== 'racing') break;
        if (pickedAt < 0) continue;
        const p2 = race.player, since = race.raceTime - pickedAt;
        // Hold the freshly rolled Dewdrop in the slot; wait out the roulette so the slot reads DEWDROP / dew shield.
        if (p2.item.held !== 'dewdrop' || since < POD.rouletteTime + 0.12) continue;
        const pb = shotBox(shotChaseView(race), p2.x, p2.y, 52, 68);
        if (!shotBoxClear(pb)) continue;
        out.state = 'race';
        out.toast = { kind: 'toast', title: 'ITEM GET: DEWDROP', t: 0.3, max: 1.7, accent: '#9ff2ec' };
        out.worldOpts = { warmOverlay: 0.15 };
        return true;
      }
      return false;
    };
    for (let seed = 1; seed <= 60; seed += 1) for (const lane of [12, 16, 20]) if (tryPickup(seed, lane)) return out;
    out.state = 'race';
    out.toast = { kind: 'toast', title: 'ITEM GET: DEWDROP', t: 0.3, max: 1.7, accent: '#9ff2ec' };
    out.worldOpts = { warmOverlay: 0.15 };
    return out;
  }
  if (key === 'finish') {
    for (let seed = 1; seed <= 80; seed += 1) {
      prepareRun(game, seed, 10 + (seed % 5) * 2);
      let crossed = false;
      for (let i = 0; i < Math.floor(75 / STEP) && race.phase === 'racing'; i += 1) {
        const p = race.player, ctl = computeAIControls(p, race, STEP);
        const ev = race.step(STEP, ctl);
        for (const e of ev) {
          if (fx) fx.emitEvent(e, race);
          if (e.type === 'finish' && e.kart === p && e.place === 1) crossed = true;
        }
        if (fx) fx.update(STEP, race);
        if (crossed) break;
      }
      if (crossed) {
        out.state = 'finish';
        out.finishTime = 0.25;
        out.worldOpts = { warmOverlay: 0 };
        return out;
      }
    }
    out.state = 'finish';
    out.finishTime = 0.25;
    out.worldOpts = { warmOverlay: 0 };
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
function captureRecapFrames(game) {
  const specs = [
    { key: 'grid', mode: 'full', title: 'THE START', caption: 'six karts, one clean launch' },
    { key: 'race', mode: 'chase', title: 'DRIFT TURBO', caption: 'hold SPACE, release to boost' },
    { key: 'item', mode: 'chase', title: 'ITEM: FIREFLY', caption: 'hidden pods roll a boost' },
    { key: 'win', mode: 'full', title: 'FINISH 1ST', caption: '3 laps, you take the flag' },
  ];
  const live = game.renderer.ctx.canvas, prevTime = game.time, frames = [];
  for (const spec of specs) {
    const s = stageShot(spec.key, game);
    game.state = s.state; game.banner = s.banner; game.toast = s.toast; game.worldOpts = s.worldOpts || { warmOverlay: 0 };
    game.renderer.setCameraMode(spec.mode, game.race, true);
    game.time = 1.5; game.finishTime = 0; game.resultsTime = 0;
    for (let k = 0; k < 3; k += 1) { game.time += 1 / 60; render(1 / 60); }
    const canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 720;
    canvas.getContext('2d').drawImage(live, 0, 0, live.width, live.height, 0, 0, 1280, 720);
    frames.push({ canvas, title: spec.title, caption: spec.caption });
  }
  game.time = prevTime;
  return frames;
}
