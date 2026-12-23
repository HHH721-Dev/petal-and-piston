// hud.js — poster HUD (LAP/POS/ITEM/standings), banners, title poster, pause, FINISH and results.
const INK = PALETTE.ink, SERIF = FONTS.display, SANS = FONTS.sans;
function T(c, s, x, y, sz, col, al = 'left', fam = SANS) {
  c.save(); c.font = `bold ${sz}px ${fam}`; c.textAlign = al; c.textBaseline = 'top'; c.fillStyle = col; c.fillText(s, x, y);
  const w = c.measureText(s).width; c.restore(); return w;
}
function TM(c, s, x, y, sz, col, al = 'center', fam = SANS) {
  c.save(); c.font = `bold ${sz}px ${fam}`; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); c.restore();
}
function TS(c, s, x, y, sz, col, al, st, sw, sh) {
  c.save(); c.font = `bold ${sz}px ${SANS}`; c.textAlign = al; c.textBaseline = 'top'; c.lineJoin = 'round';
  if (sh) { c.fillStyle = sh; c.fillText(s, x + 2, y + 3); }
  c.strokeStyle = st; c.lineWidth = sw; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); c.restore();
}
function SP(c, s, x, y, sz, sp, al = 'left', col = PALETTE.cream, fam = SERIF, st = null, sw = 5, sh = null) {
  c.save(); c.font = `bold ${sz}px ${fam}`; c.textBaseline = 'top'; c.textAlign = 'left'; c.lineJoin = 'round';
  const ch = [...s], ws = ch.map((k) => c.measureText(k).width);
  let total = ws.reduce((a, b) => a + b + sp, 0) - sp, cx = al === 'center' ? x - total / 2 : al === 'right' ? x - total : x;
  for (let i = 0; i < ch.length; i += 1) {
    if (sh) { c.fillStyle = sh; c.fillText(ch[i], cx + 3, y + 4); }
    if (st) { c.strokeStyle = st; c.lineWidth = sw; c.strokeText(ch[i], cx, y); }
    c.fillStyle = col; c.fillText(ch[i], cx, y); cx += ws[i] + sp;
  }
  c.restore(); return total;
}
function drawEmblem(c, x, y, size) {
  c.save(); c.translate(x, y); c.scale(size / 64, size / 64);
  circ(c, 0, 0, 30, 'rgba(20,16,14,0.9)'); c.strokeStyle = PALETTE.brassLight; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 29, 0, TAU); c.stroke();
  for (const [deg, col] of [[-96, PALETTE.coral], [-54, PALETTE.lilac], [0, PALETTE.cream], [54, PALETTE.lilac], [96, PALETTE.coral]]) {
    c.save(); c.rotate((deg * Math.PI) / 180); ell(c, 0, -17, 6.2, 10, 0, col); ell(c, -1.5, -19, 2.2, 4.4, 0, 'rgba(255,255,255,0.28)'); c.restore();
  }
  c.fillStyle = '#c9a256'; roundRect(c, -12, -5, 24, 20, 4); c.fill(); c.strokeStyle = '#4b3417'; c.lineWidth = 1.8; c.stroke();
  c.fillStyle = '#8d6a2c'; c.fillRect(-12, 0, 24, 2.6); c.fillRect(-12, 5, 24, 2.2); ell(c, -4, 11, 5, 8, 0, '#f6e1a8');
  c.restore();
}
function drawItemIcon(c, id, x, y, r) {
  c.save(); c.translate(x, y); circ(c, 0, 0, r, 'rgba(42,32,24,0.12)');
  c.strokeStyle = 'rgba(184,137,62,0.9)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); c.scale(r / 22, r / 22);
  if (id === 'firefly') {
    circ(c, 0, 0, 17, 'rgba(255,220,100,0.3)'); ell(c, -5, -7, 7, 4, -0.6, 'rgba(220,248,255,0.75)'); ell(c, 5, -7, 7, 4, 0.6, 'rgba(220,248,255,0.75)');
    c.fillStyle = '#ffcf4a'; c.beginPath(); c.ellipse(0, 1, 6.4, 9, 0, 0, TAU); c.fill(); c.strokeStyle = '#7a4a1e'; c.lineWidth = 1.8; c.stroke();
    circ(c, 0, -6, 3.4, '#fff8d8'); circ(c, -1.7, -6.4, 1, '#5a3312'); circ(c, 1.7, -6.4, 1, '#5a3312');
    c.strokeStyle = '#ffcf4a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-4, 9); c.lineTo(-6, 13); c.moveTo(4, 9); c.lineTo(6, 13); c.stroke();
  } else if (id === 'hornet') {
    circ(c, 0, 0, 17, 'rgba(255,180,90,0.35)'); ell(c, -7, -5, 8, 4, -0.5, 'rgba(235,246,255,0.78)'); ell(c, 7, -5, 8, 4, 0.5, 'rgba(235,246,255,0.78)');
    c.save(); c.rotate(-0.5); quadPath(c, [[0, 16], [-3.5, 8], [3.5, 8]]); c.fillStyle = '#2a2018'; c.fill(); ell(c, 0, 1, 7, 10, 0, '#ffb347');
    c.strokeStyle = '#3a2414'; c.lineWidth = 2; c.beginPath(); c.moveTo(-6.6, -2); c.lineTo(6.6, -2); c.moveTo(-5.2, 3); c.lineTo(5.2, 3); c.stroke(); circ(c, 0, -9, 4, '#fff4cf'); c.restore();
  } else if (id === 'dewdrop') {
    circ(c, 0, 0, 16, 'rgba(127,224,222,0.4)'); c.fillStyle = '#7fe0de'; c.beginPath(); c.moveTo(0, -15); c.bezierCurveTo(10, -2, 11, 8, 0, 12); c.bezierCurveTo(-11, 8, -10, -2, 0, -15); c.fill();
    c.strokeStyle = '#2c7b84'; c.lineWidth = 2; c.stroke(); ell(c, -4, -2, 2.6, 5, -0.4, 'rgba(255,255,255,0.78)'); ell(c, 7, 11, 6, 3, -0.5, '#6fa85c');
  } else { c.strokeStyle = 'rgba(42,32,24,0.5)'; c.lineWidth = 2; c.setLineDash([4, 4]); c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.stroke(); c.setLineDash([]); TM(c, '—', 0, 0, 20, 'rgba(42,32,24,0.55)', 'center', SERIF); }
  c.restore();
}
function drawPaper(c, x, y, w, h, opt = {}) {
  const r = opt.radius ?? 10;
  c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 12; c.shadowOffsetY = 5;
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, opt.top ?? '#f8efd8'); g.addColorStop(1, opt.bottom ?? '#e7d5b1');
  c.fillStyle = g; roundRect(c, x, y, w, h, r); c.fill(); c.restore();
  c.save(); c.strokeStyle = opt.border ?? PALETTE.brass; c.lineWidth = 2.2; roundRect(c, x + 1, y + 1, w - 2, h - 2, r - 1); c.stroke();
  c.strokeStyle = 'rgba(184,137,62,0.4)'; c.lineWidth = 1; roundRect(c, x + 5.5, y + 5.5, w - 11, h - 11, Math.max(2, r - 5)); c.stroke();
  c.fillStyle = PALETTE.vermilion; roundRect(c, x + 8, y + 12, 4, 15, 2); c.fill(); c.restore();
}
function drawTopBand(c) {
  const g = c.createLinearGradient(0, 0, 0, 118); g.addColorStop(0, 'rgba(5,13,21,0.86)'); g.addColorStop(0.72, 'rgba(5,13,21,0.55)'); g.addColorStop(1, 'rgba(5,13,21,0)');
  c.fillStyle = g; c.fillRect(0, 0, FIELD.width, 118);
}
function drawLapPosTicket(c, race) {
  const { x, y, w, h } = HUD.topLeft, p = race.player;
  drawPaper(c, x, y, w, h);
  T(c, 'LAP', x + 26, y + 11, 20, PALETTE.vermilion); T(c, `${Math.min(TOTAL_LAPS, Math.max(1, p.lap + 1))}/${TOTAL_LAPS}`, x + 20, y + 33, 44, INK, 'left', SERIF);
  c.save(); c.strokeStyle = 'rgba(184,137,62,0.75)'; c.lineWidth = 2; c.setLineDash([3, 5]); c.beginPath(); c.moveTo(x + 142, y + 12); c.lineTo(x + 142, y + h - 12); c.stroke(); c.restore();
  T(c, 'POS', x + 160, y + 11, 20, PALETTE.vermilion); T(c, `${p.rank}/6`, x + 158, y + 33, 44, INK, 'left', SERIF);
}
function drawTimerBlock(c, race) {
  const cx = HUD.timerCenter.x, p = race.player;
  drawEmblem(c, cx - 162, 31, 27); SP(c, 'PETAL & PISTON', cx + 10, 7, 24, 1.6, 'center', PALETTE.cream, SERIF, 'rgba(8,16,24,0.75)', 4, 'rgba(0,0,0,0.65)');
  SP(c, 'MIDNIGHT GARDEN GRAND PRIX', cx + 2, 35, 13, 1.7, 'center', '#e9c27c', SANS, 'rgba(6,14,22,0.85)', 3);
  TS(c, formatTime(race.phase === 'countdown' ? 0 : race.raceTime), cx, 52, 30, PALETTE.paper, 'center', 'rgba(6,14,22,0.85)', 5);
  const cur = p.lap >= 0 && race.phase !== 'countdown' ? Math.max(0, race.raceTime - p.lapStart) : 0;
  const fast = race.fastestLap.kart === p && Number.isFinite(race.fastestLap.time) && p.bestLap > 0 && Math.abs(p.bestLap - race.fastestLap.time) < 1e-6;
  TS(c, `LAP ${formatLap(cur)}   ·   BEST ${p.bestLap > 0 ? formatLap(p.bestLap) : '--.--'}`, cx, 88, 18, fast ? '#ffd77a' : PALETTE.cream, 'center', 'rgba(6,14,22,0.85)', 4);
  if (fast) circ(c, cx + 152, 98, 4, '#ffd77a');
}
function drawItemSlot(c, race, game) {
  const { x, y, w, h } = HUD.itemSlot, p = race.player, held = p.item.held;
  drawPaper(c, x, y, w, h); T(c, 'ITEM', x + 22, y + 8, 20, PALETTE.vermilion);
  let icon = null, name = 'EMPTY', blurb = 'grab a pod', pulse = 0;
  if (held === 'roulette') { const i = ((p.item.shownIndex % 3) + 3) % 3; icon = ITEM_IDS[i]; name = ITEM_LABELS[icon]; blurb = 'rolling…'; pulse = 0.5 + 0.5 * Math.sin(game.time * 34); }
  else if (held) { icon = held; name = ITEM_LABELS[held]; blurb = ITEM_BLURBS[held]; pulse = 0.5 + 0.5 * Math.sin(game.time * 5); }
  else if (p.boostTime > 0 && p.boostKind === 'firefly') { icon = 'firefly'; name = 'FIREFLY'; blurb = 'boost active!'; pulse = 0.5 + 0.5 * Math.sin(game.time * 12); }
  else if (p.shield > 0) { icon = 'dewdrop'; name = 'DEWDROP'; blurb = 'shield active!'; pulse = 0.5 + 0.5 * Math.sin(game.time * 6); }
  if (pulse > 0) { c.save(); c.globalAlpha = 0.25 + pulse * 0.3; circ(c, x + 46, y + 48, 29, '#ffcf6a'); c.restore(); }
  drawItemIcon(c, icon, x + 46, y + 48, 23); T(c, name, x + 80, y + 26, 25, INK, 'left', SERIF); T(c, blurb, x + 80, y + 55, 20, PALETTE.inkSoft);
}
function drawStandings(c, race) {
  const { x, y, w, h } = HUD.standings;
  drawPaper(c, x, y, w, h); T(c, 'STANDINGS', x + 22, y + 10, 22, INK, 'left', SERIF);
  c.strokeStyle = 'rgba(184,137,62,0.8)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 14, y + 38); c.lineTo(x + w - 14, y + 38); c.stroke();
  for (let i = 0; i < race.order.length; i += 1) {
    const k = race.order[i], ry = y + 42 + i * 33, me = k.isPlayer;
    if (me) { c.fillStyle = PALETTE.vermilion; roundRect(c, x + 10, ry, w - 20, 30, 6); c.fill(); c.strokeStyle = '#ffd9a0'; c.lineWidth = 1.4; c.stroke(); }
    else if (i % 2) { c.fillStyle = 'rgba(184,137,62,0.12)'; roundRect(c, x + 10, ry, w - 20, 30, 6); c.fill(); }
    T(c, String(i + 1), x + 20, ry + 5, 22, me ? '#ffe9bf' : PALETTE.vermilion, 'left', SERIF);
    circ(c, x + 46, ry + 15, 8.5, k.driver.ui); c.strokeStyle = me ? '#fff1d0' : 'rgba(42,32,24,0.85)'; c.lineWidth = 2; c.beginPath(); c.arc(x + 46, ry + 15, 8.5, 0, TAU); c.stroke();
    T(c, k.name, x + 63, ry + 5, 21, me ? PALETTE.cream : INK); T(c, me ? 'YOU' : `#${k.number}`, x + w - 20, ry + 6, 20, me ? '#ffe9bf' : PALETTE.inkSoft, 'right');
    if (race.fastestLap.kart === k && Number.isFinite(race.fastestLap.time)) circ(c, x + w - 64, ry + 15, 3.4, me ? '#ffe9bf' : PALETTE.brass);
  }
}
function drawBanner(c, b) {
  if (!b) return;
  const k = b.t / b.max, alpha = Math.min(1, b.t / 0.22) * (k > 0.8 ? Math.max(0, 1 - (k - 0.8) / 0.2) : 1), toast = b.kind === 'toast';
  const scale = toast ? 0.94 + 0.06 * Math.min(1, b.t / 0.18) : 0.82 + 0.18 * Math.min(1, b.t / 0.2);
  c.save(); c.globalAlpha = alpha; c.translate(FIELD.width / 2, toast ? 286 : 206); c.scale(scale, scale);
  if (toast) {
    c.font = `bold 28px ${SANS}`; const tw = c.measureText(b.title).width + 64;
    c.fillStyle = 'rgba(8,16,24,0.82)'; roundRect(c, -tw / 2, -26, tw, 52, 26); c.fill(); c.strokeStyle = b.accent ?? '#ffd77a'; c.lineWidth = 2.5; c.stroke();
    TM(c, b.title, 0, -2, 28, b.accent ?? '#ffd77a', 'center', SERIF); c.restore(); return;
  }
  const fs = b.kind === 'final' ? 58 : 52; c.font = `bold ${fs}px ${SERIF}`;
  const tw = c.measureText(b.title).width, w = Math.max(360, tw + 120), h = b.sub ? 96 : 82;
  for (const side of [-1, 1]) for (let r = 0; r < 3; r += 1) for (let i = 0; i < 2; i += 1) { c.fillStyle = (r + i) % 2 === 0 ? '#f6ecd6' : '#1d1713'; c.fillRect(side * (w / 2 + 24) - 26 + i * 13, -h / 2 + 8 + r * 13, 13, 13); }
  c.save(); c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 16; c.shadowOffsetY = 6;
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#f9f0da'); g.addColorStop(1, '#e6d3ae'); c.fillStyle = g; roundRect(c, -w / 2, -h / 2, w, h, 12); c.fill(); c.restore();
  c.strokeStyle = b.kind === 'final' ? PALETTE.vermilion : PALETTE.brass; c.lineWidth = 4; roundRect(c, -w / 2, -h / 2, w, h, 12); c.stroke();
  c.fillStyle = PALETTE.vermilion; c.fillRect(-w / 2 + 26, -h / 2 + 16, 8, h - 32); c.fillRect(w / 2 - 34, -h / 2 + 16, 8, h - 32);
  if (b.sub) { T(c, b.title, 0, -h / 2 + 12, fs, b.kind === 'final' ? PALETTE.vermilionDeep : INK, 'center', SERIF); T(c, b.sub, 0, h / 2 - 30, 20, PALETTE.inkSoft, 'center'); }
  else TM(c, b.title, 0, 0, fs, b.kind === 'final' ? PALETTE.vermilionDeep : INK, 'center', SERIF);
  c.restore();
}
function drawCountdown(c, race) {
  if (race.phase === 'countdown') {
    const rem = race.countdownRemaining, n = Math.min(3, Math.max(1, Math.ceil(rem))), frac = rem - Math.floor(rem), pop = 1 + (frac > 0.75 ? (frac - 0.75) * 2.4 : 0), alpha = frac < 0.12 ? frac / 0.12 : 1;
    c.save(); c.translate(1118, 536); c.globalAlpha = 0.62 * alpha; circ(c, 0, 0, 90 * pop, 'rgba(6,14,22,0.72)');
    c.globalAlpha = alpha; c.strokeStyle = 'rgba(230,194,124,0.8)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 82 * pop, 0, TAU); c.stroke(); c.scale(pop, pop);
    const g = c.createLinearGradient(0, -64, 0, 64); g.addColorStop(0, '#fff6dc'); g.addColorStop(1, '#e8b25e');
    c.font = `bold 136px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(10,18,26,0.92)'; c.lineWidth = 14; c.strokeText(String(n), 0, 8); c.fillStyle = g; c.fillText(String(n), 0, 8); c.restore();
    const hint = 'Hold THROTTLE as the 1 fades for a ROCKET START';
    c.save(); c.globalAlpha = 0.92; c.font = `bold 22px ${SANS}`; const tw = c.measureText(hint).width + 48;
    c.fillStyle = 'rgba(8,16,24,0.78)'; roundRect(c, 640 - tw / 2, 528, tw, 44, 22); c.fill(); c.strokeStyle = 'rgba(230,194,124,0.65)'; c.lineWidth = 1.6; c.stroke();
    TM(c, hint, 640, 550, 22, '#ffe6b0'); c.restore();
    const spec = 'DRIFT TURBO · HOMING HORNET · DEWDROP SHIELD · SOIL CUT';
    c.save(); c.font = `bold 21px ${SANS}`; const sw = c.measureText(spec).width + 64;
    c.fillStyle = 'rgba(8,16,24,0.84)'; roundRect(c, 640 - sw / 2, 660, sw, 40, 20); c.fill();
    c.strokeStyle = 'rgba(230,194,124,0.65)'; c.lineWidth = 1.6; c.stroke();
    TM(c, spec, 640, 680, 21, '#f3e7cd'); c.restore();
  } else if (race.goFlash > 0) {
    const k = race.goFlash / 0.85, pop = 1 + (1 - k) * 0.25;
    c.save(); c.translate(1118, 528); c.globalAlpha = Math.min(1, k * 2.4); c.scale(pop, pop);
    c.font = `bold 146px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(10,18,26,0.92)'; c.lineWidth = 16; c.strokeText('GO!', 0, 0);
    const g = c.createLinearGradient(0, -75, 0, 75); g.addColorStop(0, '#fff7d8'); g.addColorStop(0.55, '#ffd27a'); g.addColorStop(1, '#e07b3a'); c.fillStyle = g; c.fillText('GO!', 0, 0); c.restore();
  }
}
function drawTitle(c, game) {
  const g = c.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, 'rgba(5,12,20,0.82)'); g.addColorStop(0.3, 'rgba(5,12,20,0.36)'); g.addColorStop(0.7, 'rgba(5,12,20,0.4)'); g.addColorStop(1, 'rgba(5,12,20,0.78)');
  c.fillStyle = g; c.fillRect(0, 0, 1280, 720);
  drawEmblem(c, 640, 66, 56); SP(c, 'PETAL & PISTON', 640, 100, 78, 4, 'center', '#f8eed8', SERIF, 'rgba(8,16,24,0.9)', 8, 'rgba(0,0,0,0.75)');
  SP(c, 'A MIDNIGHT GARDEN GRAND PRIX', 640, 186, 24, 4.5, 'center', '#e9c27c', SANS, null, 0, 'rgba(0,0,0,0.7)');
  c.strokeStyle = 'rgba(230,194,124,0.75)'; c.lineWidth = 2; c.beginPath(); c.moveTo(330, 228); c.lineTo(610, 228); c.moveTo(670, 228); c.lineTo(950, 228); c.stroke();
  c.save(); c.translate(640, 228); c.rotate(Math.PI / 4); c.fillStyle = '#e9c27c'; c.fillRect(-5, -5, 10, 10); c.restore();
  drawPaper(c, 210, 252, 860, 326, { radius: 14 });
  T(c, 'THREE LAPS THROUGH THE AFTER-RAIN GARDEN', 640, 270, 25, PALETTE.vermilionDeep, 'center', SERIF);
  const rows = [['THROTTLE', 'W / ↑'], ['BRAKE · REVERSE', 'S / ↓'], ['STEER', 'A D / ← →'], ['DRIFT', 'hold SPACE'], ['USE ITEM', 'E or F'], ['CHASE CAM', 'C'], ['PAUSE·RESET·MUTE', 'P · R · M']];
  for (let i = 0; i < 4; i += 1) {
    const y = 314 + i * 33; T(c, rows[i][0], 248, y, 20, PALETTE.inkSoft); T(c, rows[i][1], 602, y, 20, INK, 'right');
  }
  for (let i = 0; i < 3; i += 1) {
    const y = 314 + i * 33; T(c, rows[i + 4][0], 668, y, 20, PALETTE.inkSoft); T(c, rows[i + 4][1], 1034, y, 20, INK, 'right');
  }
  c.strokeStyle = 'rgba(184,137,62,0.45)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(640, 306); c.lineTo(640, 440); c.moveTo(246, 454); c.lineTo(1034, 454); c.stroke();
  T(c, 'ITEMS:  FIREFLY boost   ·   HORNET homing dart   ·   DEWDROP shield', 640, 486, 20, INK, 'center');
  const prompt = game.touch ? 'TAP TO START' : 'PRESS ENTER TO RACE';
  c.save(); c.globalAlpha = 0.72 + 0.28 * Math.sin(game.time * 3.4); c.font = `bold 38px ${SERIF}`; const tw = c.measureText(prompt).width + 96;
  c.fillStyle = PALETTE.vermilion; roundRect(c, 640 - tw / 2, 604, tw, 64, 32); c.fill(); c.strokeStyle = '#ffe6b8'; c.lineWidth = 2.5; c.stroke();
  TM(c, prompt, 640, 636, 38, '#fff3dc', 'center', SERIF); c.restore();
  TS(c, '6 karts  ·  3 laps  ·  1 midnight garden', 640, 682, 20, 'rgba(246,236,214,0.85)', 'center', 'rgba(6,14,22,0.8)', 3);
  if (game.muted) TS(c, 'SOUND OFF (M)', 1256, 690, 20, '#ffd77a', 'right', 'rgba(6,14,22,0.85)', 4);
}
function drawPause(c, game) {
  c.fillStyle = 'rgba(4,10,18,0.62)'; c.fillRect(0, 0, 1280, 720);
  const x = 326, y = 110, w = 628, h = 500; drawPaper(c, x, y, w, h, { radius: 16 });
  drawEmblem(c, 640, y + 42, 38); T(c, 'PAUSED', 640, y + 68, 58, INK, 'center', SERIF);
  const rows = [['Throttle / Brake', 'W / ↑   ·   S / ↓'], ['Steer', 'A D  or  ← →'], ['Drift', 'hold SPACE, release to boost'], ['Use item', 'E or F'], ['Chase cam', 'C  (toggle full / chase)'], ['Reset kart to track', 'R'], ['Mute sound', game.muted ? 'M  (currently OFF)' : 'M  (currently ON)']];
  for (let i = 0; i < rows.length; i += 1) { T(c, rows[i][0], x + 78, y + 164 + i * 32, 22, PALETTE.inkSoft); T(c, rows[i][1], x + w - 78, y + 164 + i * 32, 22, INK, 'right'); }
  c.strokeStyle = 'rgba(184,137,62,0.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 60, y + h - 80); c.lineTo(x + w - 60, y + h - 80); c.stroke();
  T(c, game.touch ? 'Tap II to resume' : 'P / ESC / ENTER — RESUME', 640, y + h - 58, 25, PALETTE.vermilionDeep, 'center', SERIF);
}
function drawChaseHint(c, game) {
  if (!game.renderer || game.renderer.camera.mode !== 'chase') return;
  const label = 'CHASE CAM · C';
  c.save(); c.font = `bold 15px ${SANS}`; const tw = c.measureText(label).width + 30;
  c.fillStyle = 'rgba(8,16,24,0.74)'; roundRect(c, 18, 678, tw, 28, 14); c.fill();
  c.strokeStyle = 'rgba(230,194,124,0.55)'; c.lineWidth = 1.4; c.stroke();
  TM(c, label, 18 + tw / 2, 692, 15, '#e9c27c'); c.restore();
}
function drawDriftPill(c, p, top = 640) {
  const ready = p.driftTier >= 1, label = ready ? 'MINI-TURBO READY' : 'DRIFT CHARGE';
  const segW = 48, segH = 18, segGap = 5, barW = segW * 3 + segGap * 2;
  c.save(); c.font = `bold 26px ${SANS}`;
  const lw = c.measureText(label).width, padX = 22, gap = 16;
  const pillW = Math.ceil(padX * 2 + lw + gap + barW), pillH = 58;
  const x = Math.round(640 - pillW / 2);
  c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 10; c.shadowOffsetY = 4;
  c.fillStyle = 'rgba(7,14,22,0.88)'; roundRect(c, x, top, pillW, pillH, pillH / 2); c.fill();
  c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.strokeStyle = ready ? '#ffd77a' : 'rgba(230,194,124,0.65)'; c.lineWidth = ready ? 3 : 1.8;
  roundRect(c, x + 1, top + 1, pillW - 2, pillH - 2, pillH / 2 - 1); c.stroke();
  TM(c, label, x + padX, top + pillH / 2 + 1, 26, ready ? '#ffe6b0' : '#f3e7cd', 'left', SANS);
  const bx = x + padX + lw + gap, by = top + (pillH - segH) / 2, tiers = DRIFT.tiers, cols = DRIFT.tierColors;
  for (let i = 0; i < 3; i += 1) {
    const sx = bx + i * (segW + segGap), lo = i ? tiers[i - 1] : 0, fill = clamp((p.driftCharge - lo) / (tiers[i] - lo), 0, 1);
    c.fillStyle = 'rgba(243,231,205,0.18)'; roundRect(c, sx, by, segW, segH, 6); c.fill();
    c.strokeStyle = 'rgba(243,231,205,0.34)'; c.lineWidth = 1; roundRect(c, sx, by, segW, segH, 5); c.stroke();
    if (fill > 0) {
      c.fillStyle = cols[i]; roundRect(c, sx, by, Math.max(5, segW * fill), segH, 6); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.34)'; roundRect(c, sx + 2, by + 2, Math.max(2, segW * fill - 4), 5, 2); c.fill();
    }
  }
  c.restore();
}
function drawShortcutPill(c, p, top = 640) {
  const label = 'SOIL CUT';
  c.save(); c.font = `bold 28px ${SANS}`;
  const lw = c.measureText(label).width, iconW = 30, padX = 24, gap = 14;
  const pillW = Math.ceil(padX * 2 + iconW + gap + lw), pillH = 58;
  const x = Math.round(640 - pillW / 2), iy = top + pillH / 2, ix = x + padX;
  c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 10; c.shadowOffsetY = 4;
  c.fillStyle = 'rgba(24,15,10,0.9)'; roundRect(c, x, top, pillW, pillH, pillH / 2); c.fill();
  c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.strokeStyle = '#ffb45a'; c.lineWidth = 2.8; roundRect(c, x + 1, top + 1, pillW - 2, pillH - 2, pillH / 2 - 1); c.stroke();
  c.fillStyle = '#7a5a3f'; roundRect(c, ix, iy - 14, iconW, 28, 8); c.fill();
  c.strokeStyle = '#3c2818'; c.lineWidth = 2; c.lineCap = 'round';
  for (let i = -1; i <= 1; i += 1) { c.beginPath(); c.moveTo(ix + 7, iy + i * 6.5 - 2); c.lineTo(ix + iconW - 7, iy + i * 6.5 + 2); c.stroke(); }
  TM(c, label, ix + iconW + gap, iy + 1, 28, '#ffe6b0', 'left', SANS);
  c.restore();
}
function drawMechanicPills(c, race) {
  const p = race.player; if (!p) return;
  if (p.onShortcut) drawShortcutPill(c, p, 640);
  if (p.drifting) drawDriftPill(c, p, p.onShortcut ? 574 : 640);
}
function placeOrdinal(n) { return n === 1 ? '1ST' : n === 2 ? '2ND' : n === 3 ? '3RD' : `${n}TH`; }
function drawFinishSplash(c, game) {
  const k = Math.min(1, (game.finishTime ?? 0) / 0.2);
  c.fillStyle = 'rgba(4,10,18,0.28)'; c.fillRect(0, 0, 1280, 720);
  c.save(); c.translate(640, 320); c.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k);
  SP(c, 'FINISH', 0, -60, 140, 10, 'center', '#ffd27a', SERIF, 'rgba(8,16,24,0.92)', 16, 'rgba(0,0,0,0.75)');
  for (let i = 0; i < 20; i += 1) { c.fillStyle = i % 2 ? '#1d1713' : '#f6ecd6'; c.fillRect(-200 + i * 20, 96, 20, 16); }
  c.restore();
  TS(c, `You crossed the line — ${placeOrdinal(game.race.playerPlace)}!`, 640, 452, 30, '#fff2d4', 'center', 'rgba(6,14,22,0.9)', 6);
  TS(c, 'Tallying the rest of the field…', 640, 494, 21, '#e9c27c', 'center', 'rgba(6,14,22,0.85)', 4);
}
function drawResults(c, game) {
  const race = game.race, res = race.results; if (!res) return;
  c.fillStyle = 'rgba(4,10,18,0.12)'; c.fillRect(0, 0, 1280, 720);
  drawEmblem(c, 76, 46, 40); SP(c, 'PETAL & PISTON', 104, 22, 26, 2, 'left', '#f8eed8', SERIF, null, 0, 'rgba(0,0,0,0.7)');
  T(c, 'MIDNIGHT GARDEN GRAND PRIX  ·  FINAL CLASSIFICATION', 104, 56, 20, '#e9c27c');
  const rank = res.playerRank, won = rank === 1;
  c.save(); c.translate(234, 246); c.rotate(-0.055);
  const g = c.createLinearGradient(0, -110, 0, 100);
  if (won) { g.addColorStop(0, '#fff6d8'); g.addColorStop(0.5, '#ffd27a'); g.addColorStop(1, '#d98a34'); } else { g.addColorStop(0, '#fff3d8'); g.addColorStop(0.55, '#f0cf96'); g.addColorStop(1, '#b98d55'); }
  c.font = `bold 176px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.strokeStyle = 'rgba(8,16,24,0.92)'; c.lineWidth = 18; c.strokeText(placeOrdinal(rank), 0, 0); c.fillStyle = g; c.fillText(placeOrdinal(rank), 0, 0); c.restore();
  if (won) { SP(c, 'GARDEN CHAMPION!', 226, 366, 32, 1.4, 'center', '#ffe9b8', SERIF, 'rgba(8,16,24,0.9)', 7, 'rgba(0,0,0,0.75)'); TS(c, 'You took the chequered flag!', 226, 414, 21, '#f3e7cd', 'center', 'rgba(8,16,24,0.9)', 4); }
  else { SP(c, `${res.winner.name.toUpperCase()} WINS`, 226, 368, 32, 1.4, 'center', '#f8eed8', SERIF, 'rgba(8,16,24,0.9)', 7, 'rgba(0,0,0,0.75)'); TS(c, `You placed ${placeOrdinal(rank)} · ${formatTime(res.totalTime)}`, 226, 414, 21, '#f3e7cd', 'center', 'rgba(8,16,24,0.9)', 4); }
  const sx = 54, sy = 464; drawPaper(c, sx, sy, 360, 148, { radius: 12 });
  T(c, 'YOUR RACE', sx + 22, sy + 14, 20, PALETTE.vermilion); T(c, 'TOTAL TIME', sx + 22, sy + 44, 20, PALETTE.inkSoft); T(c, formatTime(res.totalTime), sx + 22, sy + 66, 36, INK, 'left', SERIF);
  T(c, 'BEST LAP', sx + 196, sy + 44, 20, PALETTE.inkSoft);
  const pFast = res.fastestLap.kart === race.player; T(c, formatLap(res.bestLap), sx + 196, sy + 66, 36, pFast ? PALETTE.vermilionDeep : INK, 'left', SERIF);
  if (pFast) circ(c, sx + 332, sy + 86, 5, '#e6b24a');
  T(c, `LAPS  ${race.player.lapTimes.map((t) => formatLap(t)).join('  ·  ')}`, sx + 22, sy + 116, 20, PALETTE.inkSoft);
  c.save(); c.globalAlpha = 0.78 + 0.22 * Math.sin(game.time * 3.6);
  const prompt = game.touch ? 'TAP TO RACE AGAIN' : 'ENTER — RACE AGAIN'; c.font = `bold 27px ${SERIF}`; const pw = c.measureText(prompt).width + 70;
  c.fillStyle = PALETTE.vermilion; roundRect(c, 234 - pw / 2, 640, pw, 54, 27); c.fill(); c.strokeStyle = '#ffe6b8'; c.lineWidth = 2.4; c.stroke();
  TM(c, prompt, 234, 667, 27, '#fff3dc', 'center', SERIF); c.restore();
  const tx = 458, ty = 96, tw = 786, th = 566; drawPaper(c, tx, ty, tw, th, { radius: 16, top: '#f9f1dc', bottom: '#e8d7b4' });
  T(c, 'FINAL STANDINGS', tx + 30, ty + 20, 34, INK, 'left', SERIF); T(c, '3 LAPS  ·  6 KARTS', tx + tw - 30, ty + 30, 20, PALETTE.vermilion, 'right');
  const cP = tx + 56, cN = tx + 132, cT = tx + 520, cB = tx + 690;
  c.strokeStyle = 'rgba(184,137,62,0.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(tx + 24, ty + 78); c.lineTo(tx + tw - 24, ty + 78); c.stroke();
  T(c, 'POS', cP, ty + 86, 20, PALETTE.inkSoft, 'center'); T(c, 'KART', cN, ty + 86, 20, PALETTE.inkSoft);
  T(c, 'TOTAL TIME', cT, ty + 86, 20, PALETTE.inkSoft, 'right'); T(c, 'BEST LAP', cB, ty + 86, 20, PALETTE.inkSoft, 'right');
  const rowY = ty + 122, rowH = 68;
  for (let i = 0; i < res.rows.length; i += 1) {
    const row = res.rows[i], k = row.kart, ry = rowY + i * rowH;
    if (row.isPlayer) { c.fillStyle = 'rgba(200,67,44,0.14)'; roundRect(c, tx + 20, ry, tw - 40, rowH - 6, 10); c.fill(); c.fillStyle = PALETTE.vermilion; roundRect(c, tx + 20, ry, 8, rowH - 6, 4); c.fill(); }
    else if (i % 2) { c.fillStyle = 'rgba(184,137,62,0.1)'; roundRect(c, tx + 20, ry, tw - 40, rowH - 6, 10); c.fill(); }
    T(c, String(row.place), cP, ry + 14, 38, i === 0 ? '#b07a1f' : i === 1 ? '#6d7785' : i === 2 ? '#a05a2c' : INK, 'center', SERIF);
    circ(c, cN + 16, ry + 30, 15, k.driver.ui); c.strokeStyle = 'rgba(42,32,24,0.85)'; c.lineWidth = 2; c.beginPath(); c.arc(cN + 16, ry + 30, 15, 0, TAU); c.stroke();
    TM(c, String(k.number), cN + 16, ry + 30, 17, '#231b15');
    T(c, row.isPlayer ? 'You' : row.name, cN + 44, ry + 16, 28, INK, 'left', SERIF);
    T(c, formatTime(row.totalTime), cT, ry + 6, 28, INK, 'right', SERIF);
    T(c, i === 0 ? 'WINNER' : `+${row.gap.toFixed(2)}s`, cT, ry + 38, 20, i === 0 ? PALETTE.vermilionDeep : PALETTE.inkSoft, 'right');
    const fastest = res.fastestLap.kart === k && Number.isFinite(res.fastestLap.time);
    T(c, formatLap(row.bestLap), cB, ry + 12, 26, fastest ? PALETTE.vermilionDeep : INK, 'right', SERIF);
    if (fastest) T(c, '★ FASTEST', cB, ry + 39, 20, '#a87620', 'right');
    if (i < res.rows.length - 1) { c.strokeStyle = 'rgba(184,137,62,0.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(tx + 32, ry + rowH - 4); c.lineTo(tx + tw - 32, ry + rowH - 4); c.stroke(); }
  }
  if (game.muted) TS(c, 'SOUND OFF (M)', 1256, 692, 20, '#ffd77a', 'right', 'rgba(6,14,22,0.85)', 4);
}
function drawHud(c, game) {
  const st = game.state;
  if (st === 'title') { drawTitle(c, game); drawChaseHint(c, game); return; }
  if (st === 'results') { drawResults(c, game); return; }
  drawTopBand(c); drawLapPosTicket(c, game.race); drawTimerBlock(c, game.race); drawItemSlot(c, game.race, game); drawStandings(c, game.race);
  if (st === 'countdown' || st === 'race') { drawCountdown(c, game.race); drawBanner(c, game.banner); drawBanner(c, game.toast); drawMechanicPills(c, game.race); }
  if (st === 'race' && game.race.autoResetNotice > 0) TS(c, 'BACK ON TRACK', 640, 560, 26, '#fff2d4', 'center', 'rgba(6,14,22,0.9)', 6);
  if (st === 'paused') drawPause(c, game);
  if (st === 'finish') { drawFinishSplash(c, game); drawBanner(c, game.banner); drawBanner(c, game.toast); }
  drawChaseHint(c, game);
}
