// main.js — boot, state machine (title/countdown/race/paused/finish/results), fixed-step loop.
const MAX_FRAME = 0.25;
const PARAMS = new URLSearchParams(window.location.search);
const SHOT = PARAMS.get('shot'), TEST_MODE = PARAMS.get('test');
const FIXED_SEED = PARAMS.has('seed') && Number.isInteger(Number.parseInt(PARAMS.get('seed') ?? '', 10)) ? Number.parseInt(PARAMS.get('seed'), 10) >>> 0 : null;
const TEST_SPEED = TEST_MODE ? Math.min(8, Math.max(1, Number.parseFloat(PARAMS.get('speed') ?? '1') || 1)) : 1;
const START_CHASE = PARAMS.get('cam') === 'chase';
const canvas = document.getElementById('game'), statusEl = document.getElementById('status'), touchRoot = document.getElementById('touch');
const touch = detectTouch() || PARAMS.get('touch') === '1';
if (touch) document.body.classList.add('touch');
const track = buildTrack(), race = createRace(track), fx = createEffects(20261223), audio = createAudio();
const renderer = createRenderer(canvas, track), input = createInput(canvas, touchRoot);
const game = {
  state: 'title', race, track, fx, audio, renderer, input, time: 0, muted: false, touch, banner: null, toast: null,
  finishTime: 0, resultsTime: 0, pausedFrom: null, worldOpts: { warmOverlay: 0 }, seedCounter: 0, lastRaceSeed: 1, shotMode: false,
};
function announce(t) { if (statusEl) statusEl.textContent = t; }
function nextSeed() {
  if (FIXED_SEED !== null) return FIXED_SEED;
  game.seedCounter += 1;
  return (Math.floor(Math.random() * 0xffffffff) ^ (game.seedCounter * 2654435761)) >>> 0;
}
function setBanner(title, sub, kind = 'lap') { game.banner = { kind, title, sub, t: 0, max: 2.0 }; }
function setToast(title, accent = '#ffd77a', max = 1.7) { game.toast = { kind: 'toast', title, t: 0, max, accent }; }
function processEvent(e) {
  audio.handleEvent(e, race); fx.emitEvent(e, race);
  const p = race.player;
  switch (e.type) {
    case 'go': if (game.state === 'countdown') { game.state = 'race'; } break;
    case 'rocket-start': if (e.player) setToast('ROCKET START!', '#ffd77a', 1.5); break;
    case 'item-use':
      if (e.kart === p && e.item) setToast(`${ITEM_LABELS[e.item]} ${e.item === 'hornet' ? 'AWAY!' : e.item === 'dewdrop' ? 'SHIELD UP!' : 'BOOST!'}`, e.item === 'dewdrop' ? '#9ff2ec' : '#ffd77a', 1.5);
      break;
    case 'lap':
      if (e.kart === p) {
        if (e.lap === 1) setBanner('LAP 2/3', `Lap time ${formatLap(e.lapTime)}`, 'lap');
        else if (e.lap === 2) setBanner('FINAL LAP', `Best lap ${formatLap(p.bestLap)}  ·  make it count`, 'final');
      }
      break;
    case 'fastest-lap': if (e.kart === p) setToast(`FASTEST LAP ${formatLap(e.lapTime)}`, '#ffe9a8', 1.9); break;
    case 'player-finish':
      game.state = 'finish'; game.finishTime = 0; game.banner = null; game.toast = null; input.clear();
    default: break;
  }
}
function processEvents(ev) { for (const e of ev) processEvent(e); }
function startRace() {
  game.lastRaceSeed = nextSeed();
  race.reset(game.lastRaceSeed); fx.reset();
  if (TEST_MODE === 'autopilot') attachAutopilot(race, 14);
  game.banner = null; game.toast = null; game.finishTime = 0; game.resultsTime = 0; game.worldOpts = { warmOverlay: 0 };
  processEvents(race.beginCountdown());
  game.state = 'countdown'; input.clear(); audio.arm(); audio.chime('start');
}
function resumeFromPause() { game.state = game.pausedFrom || 'race'; game.pausedFrom = null; input.clear(); }
function pauseGame() { if (game.state !== 'race' && game.state !== 'countdown') return; game.pausedFrom = game.state; game.state = 'paused'; input.clear(); }
function resetPlayerToTrack() {
  if (game.state !== 'race') return;
  track.resetKart(race.player); race.player.prevS = race.player.s; race.autoResetNotice = 1.8;
  setToast('RESET TO TRACK', '#f3e7cd', 1.2); fx.ring(race.player.x, race.player.y, '#f3e7cd', 0.5, 10, 42);
}
function toggleCamera() {
  if (game.state === 'results') return;
  const chase = renderer.camera.mode !== 'chase';
  renderer.setCameraMode(chase ? 'chase' : 'full', race, true);
  announce(chase ? 'Chase camera on' : 'Full circuit camera');
}
function handleActions(a) {
  if (a & ACTION_MUTE) { audio.arm(); game.muted = audio.toggleMute(); }
  if (a & ACTION_PAUSE) { if (game.state === 'paused') resumeFromPause(); else pauseGame(); }
  if (a & ACTION_CONFIRM) { if (game.state === 'title' || game.state === 'results') startRace(); else if (game.state === 'paused') resumeFromPause(); }
  if (a & ACTION_RESET) resetPlayerToTrack();
  if (a & ACTION_CAM) toggleCamera();
}
function playerControls() {
  if (TEST_MODE === 'autopilot' && race.player.ai) {
    if (race.phase === 'countdown') return autopilotCountdownControls(race);
    const c = computeAIControls(race.player, race, STEP); c.useItem = !!c.useItem; return c;
  }
  const c = input.controls(); c.useItem = input.takeItem(); return c;
}
function stepGame() {
  const ev = race.step(STEP, playerControls());
  if (ev && ev.length) processEvents(ev);
  if (race.phase === 'racing' && game.state === 'countdown') game.state = 'race';
  fx.update(STEP, race);
}
window.addEventListener('keydown', () => audio.arm());
window.addEventListener('pointerdown', () => audio.arm());
function updateOverlays(dt) {
  if (game.banner) { game.banner.t += dt; if (game.banner.t >= game.banner.max) game.banner = null; }
  if (game.toast) { game.toast.t += dt; if (game.toast.t >= game.toast.max) game.toast = null; }
}
function updateEngineSound() {
  if (game.muted) { audio.updateEngine(0, 0, false, false, false); return; }
  if (game.state === 'race') { const p = race.player; audio.updateEngine(Math.min(1, Math.abs(p.speed) / 195), race.playerThrottleHeld ? 1 : 0, p.boostTime > 0, p.drifting, true); }
  else if (game.state === 'countdown') { const th = input.controls().throttle > 0.5 || TEST_MODE === 'autopilot'; audio.updateEngine(th ? 0.14 : 0.03, th ? 1 : 0, false, false, true); }
  else audio.updateEngine(0, 0, false, false, false);
}
function render(dt = 0) {
  const st = game.state;
  if (st === 'results') { if (renderer.camera.mode !== 'full') renderer.setCameraMode('full', race, true); }
  else renderer.updateCamera(dt, race);
  renderer.drawWorld(race, fx, { time: game.time, warmOverlay: st === 'results' ? 1 : st === 'title' ? 0.3 : (game.worldOpts.warmOverlay || 0), showPods: true, petals: true });
  renderer.beginOverlay();
  drawHud(renderer.ctx, game);
}
let shotFrames = 0;
function runShotMode() {
  game.shotMode = true;
  if (SHOT === 'recap') {
    const frames = captureRecapFrames(game);
    const rc = document.createElement('canvas'); rc.width = 1280; rc.height = 720;
    paintRaceRecap(rc.getContext('2d'), frames);
    const ctx = renderer.ctx, v = renderer.view;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = PALETTE.night; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.setTransform(v.scale, 0, 0, v.scale, v.x, v.y); ctx.drawImage(rc, 0, 0);
    window.__shotReady = true;
    return;
  }
  const s = stageShot(SHOT, game);
  game.state = s.state; game.banner = s.banner; game.toast = s.toast; game.worldOpts = s.worldOpts || { warmOverlay: 0 };
  renderer.setCameraMode(START_CHASE && s.state !== 'results' ? 'chase' : 'full', race, true);
  game.time = 1.5; game.finishTime = s.finishTime ?? 0; game.resultsTime = 0;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1); last = now; game.time += dt; render(dt);
    shotFrames += 1; if (shotFrames >= 3) window.__shotReady = true;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function runInteractive() {
  race.reset(FIXED_SEED !== null ? FIXED_SEED : 20261223); fx.reset(); game.state = 'title';
  renderer.setCameraMode(START_CHASE ? 'chase' : 'full', race, true);
  let acc = 0, last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME); last = now;
    handleActions(input.takeActions());
    if (game.state === 'countdown' || game.state === 'race') {
      acc += dt * TEST_SPEED;
      let guard = 0;
      while (acc >= STEP && (game.state === 'countdown' || game.state === 'race') && guard < 80) { stepGame(); acc -= STEP; guard += 1; }
      if (guard >= 80) acc = 0;
      game.time += dt; updateOverlays(dt);
    } else if (game.state === 'finish') {
      game.finishTime += dt; game.time += dt; fx.update(dt, null); updateOverlays(dt);
      if (game.finishTime >= 1.45) {
        const res = race.finishRace();
        game.state = 'results'; game.resultsTime = 0; game.banner = null; game.toast = null; acc = 0;
      }
    } else if (game.state === 'results') { game.resultsTime += dt; game.time += dt; fx.update(dt, null); updateOverlays(dt); }
    else if (game.state === 'title') { game.time += dt; fx.update(dt, null); }
    updateEngineSound(); render(dt);
  }
  requestAnimationFrame(frame);
}
window.__petal = {
  game, race, track, fx, audio, input, renderer, getState: () => game.state,
  snapshot: () => ({
    state: game.state, phase: race.phase, raceTime: race.raceTime, countdownRemaining: race.countdownRemaining,
    playerRank: race.player.rank, playerPlace: race.playerPlace, lap: race.player.lap, displayLap: Math.min(TOTAL_LAPS, Math.max(1, race.player.lap + 1)),
    speed: race.player.speed, x: race.player.x, y: race.player.y, held: race.player.item.held, shield: race.player.shield,
    boostTime: race.player.boostTime, drifting: race.player.drifting, driftCharge: race.player.driftCharge, driftTier: race.player.driftTier,
    surface: race.player.surface, onShortcut: race.player.onShortcut,
    karts: race.karts.map((k) => ({ name: k.name, isPlayer: k.isPlayer, lap: k.lap, rank: k.rank, s: +k.s.toFixed(4), x: +k.x.toFixed(1), y: +k.y.toFixed(1), speed: +k.speed.toFixed(1), surface: k.surface, finished: k.finished, finishTime: +k.finishTime.toFixed(3), item: k.item.held, spin: +k.spin.toFixed(2), shield: +k.shield.toFixed(2), laps: k.lapTimes.map((t) => +t.toFixed(3)), bestLap: +k.bestLap.toFixed(3), stats: k.stats })),
    pods: race.pods.map((p) => ({ active: p.active, timer: +p.timer.toFixed(2) })),
    hornets: race.hornets.map((h) => ({ x: +h.x.toFixed(1), y: +h.y.toFixed(1), owner: h.owner.name, target: h.target?.name })),
    muted: game.muted,
    camera: { mode: renderer.camera.mode, zoom: +renderer.camera.zoom.toFixed(3) },
    results: race.results ? {
      playerRank: race.results.playerRank, winner: race.results.winner.name,
      fastestLap: { name: race.results.fastestLap.kart?.name, time: +race.results.fastestLap.time.toFixed(3) },
      rows: race.results.rows.map((r) => ({ place: r.place, name: r.name, isPlayer: r.isPlayer, totalTime: +r.totalTime.toFixed(3), bestLap: +r.bestLap.toFixed(3), dnf: r.dnf })),
    } : null,
  }),
};
if (SHOT) runShotMode(); else runInteractive();
