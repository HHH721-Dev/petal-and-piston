// race.js — race rules: countdown, rocket start, 3 laps, checkpoints, standings, items, results.
const ROCKET_WINDOW = 0.55, ROCKET_BOOST = { time: 0.95, mult: 1.34 };
const ZERO_CONTROLS = Object.freeze({ throttle: 0, brake: 0, steer: 0, drift: false, useItem: false });
const FINISHED_CONTROLS = Object.freeze({ throttle: 0, brake: 0.4, steer: 0, drift: false, useItem: false });
function createRace(track) {
  const karts = DRIVERS.map((d, i) => createKart(d, i)), player = karts[0];
  const race = {
    track, player, karts, rng: createRandom(1), seed: 1, pods: [], hornets: [], order: [...karts], finishOrder: [], events: [],
    phase: 'grid', raceTime: 0, countdownRemaining: 0, countdownTotal: 3, lastCount: 0, goFlash: 0,
    fastestLap: { time: Infinity, kart: null }, playerThrottleHeld: false, playerPressAt: -1, playerPlace: 6,
    playerFinished: false, results: null, autoResetNotice: 0, reset, beginCountdown, step, finishRace, stepCountdown, stepRacing,
  };
  function reset(seed = 1) {
    race.seed = seed >>> 0; race.rng = createRandom(race.seed);
    race.pods = track.pods.map((p) => ({ ...p, active: true, timer: 0 }));
    race.hornets = []; race.finishOrder = []; race.events = []; race.raceTime = 0;
    race.phase = 'grid'; race.countdownRemaining = 3; race.lastCount = 0; race.goFlash = 0;
    race.fastestLap = { time: Infinity, kart: null }; race.playerThrottleHeld = false; race.playerPressAt = -1;
    race.playerPlace = 6; race.playerFinished = false; race.results = null; race.autoResetNotice = 0;
    for (const k of karts) {
      k.ai = null; const slot = GRID_ORDER.indexOf(k.driver.id);
      placeKartOnGrid(k, track.gridSlots[slot]);
      k.raceDist = k.lap + k.s; k.rank = slot + 1; k.wasOnShortcut = false; k.aiThrottleHeld = false; k.rocketPressAt = 0; k.rocketGood = false;
    }
    for (const k of karts) if (!k.isPlayer) k.ai = createAIState(k, race.rng);
    race.order = [...karts].sort((a, b) => b.raceDist - a.raceDist);
    for (const k of karts) k.rank = race.order.indexOf(k) + 1;
    race.playerPlace = player.rank; track.locate(player);
  }
  function beginCountdown() {
    race.phase = 'countdown'; race.countdownRemaining = 3; race.lastCount = 3; race.goFlash = 0; race.raceTime = 0;
    race.playerThrottleHeld = false; race.playerPressAt = -1;
    for (const k of karts) {
      if (k.isPlayer) continue;
      const good = race.rng() < 0.5 + (k.driver.stats.accel - 1) * 2;
      k.rocketPressAt = good ? 0.08 + race.rng() * 0.38 : 0.66 + race.rng() * 0.5;
      k.aiThrottleHeld = false; k.rocketGood = false;
    }
    race.events = [{ type: 'countdown', n: 3 }];
    return race.events;
  }
  function step(dt, playerControls) {
    race.events = [];
    if (race.phase === 'countdown') stepCountdown(dt, playerControls);
    else if (race.phase === 'racing') stepRacing(dt, playerControls, true);
    return race.events;
  }
  function stepCountdown(dt, playerControls) {
    const ev = race.events, before = race.countdownRemaining;
    race.countdownRemaining -= dt;
    const th = playerControls?.throttle ?? 0;
    if (th > 0.5 && !race.playerThrottleHeld) { race.playerThrottleHeld = true; race.playerPressAt = before; }
    else if (th <= 0.5) race.playerThrottleHeld = false;
    const n = Math.ceil(race.countdownRemaining);
    if (n !== race.lastCount && n >= 1 && n <= 3) { race.lastCount = n; ev.push({ type: 'countdown', n }); }
    for (const k of karts) {
      if (k.isPlayer || k.aiThrottleHeld || race.countdownRemaining > k.rocketPressAt) continue;
      k.aiThrottleHeld = true; k.rocketGood = k.rocketPressAt <= ROCKET_WINDOW;
    }
    if (race.countdownRemaining <= 0) {
      race.countdownRemaining = 0; race.phase = 'racing'; race.raceTime = 0; race.goFlash = 0.85;
      ev.push({ type: 'go' });
      if (race.playerThrottleHeld && race.playerPressAt >= 0 && race.playerPressAt <= ROCKET_WINDOW) { addBoost(player, ROCKET_BOOST.time, ROCKET_BOOST.mult, 'rocket', 0); ev.push({ type: 'rocket-start', kart: player, player: true }); }
      for (const k of karts) if (!k.isPlayer && k.aiThrottleHeld && k.rocketGood) { addBoost(k, ROCKET_BOOST.time, ROCKET_BOOST.mult, 'rocket', 0); ev.push({ type: 'rocket-start', kart: k, player: false }); }
      for (const k of karts) k.lapStart = 0;
    }
  }
  function stepRacing(dt, playerControls, full) {
    const ev = full ? race.events : null;
    race.raceTime += dt;
    if (race.goFlash > 0) race.goFlash = Math.max(0, race.goFlash - dt);
    if (race.autoResetNotice > 0) race.autoResetNotice = Math.max(0, race.autoResetNotice - dt);
    for (const k of karts) k.rubber = k.isPlayer ? 1 : rubberBandFor(k, player, track.length);
    for (const k of karts) {
      let ctl;
      if (k.isPlayer) { ctl = playerControls || ZERO_CONTROLS; race.playerThrottleHeld = ctl.throttle > 0.5; }
      else ctl = computeAIControls(k, race, dt);
      if (k.finished) ctl = FINISHED_CONTROLS;
      else if (ctl.useItem) useItem(k, race, race.rng, ev);
      updateKart(k, ctl, dt, track, ev);
      if (k.onShortcut && !k.wasOnShortcut) { k.stats.shortcuts += 1; if (full) ev.push({ type: 'shortcut-enter', kart: k }); }
      k.wasOnShortcut = k.onShortcut; k.raceDist = k.lap + k.s;
      handleLapLine(k, ev);
    }
    if (full) resolveKartCollisions(karts.filter((k) => !k.finished), ev);
    updateItems(race, dt, race.rng, ev);
    for (const k of karts) if (!k.finished) recoverStuckKart(k, dt, full, ev);
    if (!full) return null;
    updateOrder();
    if (player.finished && race.phase === 'racing') {
      race.phase = 'player-done'; race.playerFinished = true;
      race.playerPlace = race.finishOrder.indexOf(player) + 1;
      ev.push({ type: 'player-finish', place: race.playerPlace });
    }
    return ev;
  }
  function handleLapLine(k, ev) {
    const prev = k.prevS, s = k.s;
    if (!k.finished && s > prev && s - prev < 0.5) while (k.cp < LAP_CHECKPOINTS.length && s >= LAP_CHECKPOINTS[k.cp] && prev < LAP_CHECKPOINTS[k.cp]) k.cp += 1;
    if (!k.finished && prev > 0.7 && s < 0.3) {
      if (k.lap < 0) {
        k.lap = 0; k.lapStart = race.raceTime; k.cp = 0;
        if (ev) ev.push({ type: 'cross-start', kart: k });
      } else if (k.cp >= LAP_CHECKPOINTS.length) {
        const lt = race.raceTime - k.lapStart;
        k.lapTimes.push(lt); k.lastLap = lt;
        const best = k.bestLap === 0 || lt < k.bestLap;
        if (best) k.bestLap = lt;
        k.lapStart = race.raceTime; k.lap += 1; k.cp = 0;
        if (lt < race.fastestLap.time) race.fastestLap = { time: lt, kart: k };
        if (ev) {
          ev.push({ type: 'lap', kart: k, lap: k.lap, lapTime: lt, best });
          if (race.fastestLap.kart === k && race.fastestLap.time === lt) ev.push({ type: 'fastest-lap', kart: k, lapTime: lt });
        }
      }
      if (k.lap >= TOTAL_LAPS) {
        k.finished = true; k.finishTime = race.raceTime; race.finishOrder.push(k);
        if (ev) ev.push({ type: 'finish', kart: k, place: race.finishOrder.length, player: k.isPlayer });
      }
    }
    k.prevS = s;
  }
  function updateOrder() {
    const prev = player.rank;
    const sorted = [...karts].sort((a, b) => (a.finished && b.finished ? a.finishTime - b.finishTime : a.finished !== b.finished ? (a.finished ? -1 : 1) : b.raceDist - a.raceDist));
    race.order = sorted;
    for (let i = 0; i < sorted.length; i += 1) sorted[i].rank = i + 1;
    race.playerPlace = player.rank;
    if (prev !== player.rank && race.events) race.events.push({ type: 'position', kart: player, from: prev, to: player.rank });
  }
  function recoverStuckKart(k, dt, full, ev) {
    const v = Math.abs(k.speed);
    if (k.spin > 0) { k.stuckTime = 0; k.wrongTime = 0; return; }
    k.stuckTime = v < 22 ? k.stuckTime + dt : Math.max(0, k.stuckTime - dt * 2);
    const sm = track.samples[k.trackIdx], facing = Math.cos(k.heading) * sm.tx + Math.sin(k.heading) * sm.ty;
    k.wrongTime = facing < -0.25 && v > 15 ? k.wrongTime + dt : Math.max(0, k.wrongTime - dt * 2);
    const stuck = k.stuckTime > (k.isPlayer ? 4.2 : 2.1) && (k.isPlayer ? (race.playerThrottleHeld || race.autoResetNotice > 0) : true);
    const wrong = k.wrongTime > (k.isPlayer ? 4.0 : 1.5);
    if (!stuck && !wrong && Number.isFinite(k.x) && Number.isFinite(k.y)) return;
    track.resetKart(k);
    k.prevS = k.s; k.raceDist = k.lap + k.s; k.stuckTime = 0; k.wrongTime = 0;
    if (k.isPlayer) race.autoResetNotice = 2.2;
    if (full && ev) ev.push({ type: 'reset-to-track', kart: k, player: k.isPlayer });
  }
  function finishRace() {
    race.events = [];
    let guard = 0;
    while (race.finishOrder.length < race.karts.length && guard < 45) { stepRacing(STEP, ZERO_CONTROLS, false); guard += STEP; }
    for (const k of race.karts) if (!k.finished) { k.dnf = true; k.finishTime = race.raceTime + (Math.max(0, TOTAL_LAPS - k.raceDist) * track.length) / (KART.maxSpeed * 0.7); }
    race.phase = 'done';
    const order = [...race.karts].sort((a, b) => a.finishTime - b.finishTime), wt = order[0].finishTime;
    race.results = {
      order, winner: order[0], playerRank: order.indexOf(player) + 1, totalTime: player.finishTime, bestLap: player.bestLap, fastestLap: race.fastestLap,
      rows: order.map((k, i) => ({ place: i + 1, kart: k, name: k.name, number: k.number, isPlayer: k.isPlayer, totalTime: k.finishTime, gap: i ? k.finishTime - wt : 0, bestLap: k.bestLap, lapTimes: [...k.lapTimes], dnf: !!k.dnf, stats: k.stats })),
    };
    return race.results;
  }
  reset(1);
  return race;
}
