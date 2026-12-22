// track.js — garden circuit spline, start line, grid slots, pod spots, shortcut, progress, walls.
const TRACK_CONTROL = [
  [205, 192], [295, 176], [385, 171], [490, 172], [595, 180],
  [692, 198], [782, 240], [848, 306], [882, 388], [884, 470],
  [858, 544], [808, 604], [738, 640], [656, 652], [560, 644],
  [462, 650], [372, 640], [296, 606], [230, 558], [180, 492],
  [146, 416], [126, 338], [126, 272], [152, 218],
];
const SHORTCUT_ENTRY_TARGET = [884, 470];
const SHORTCUT_EXIT_TARGET = [590, 648];
const POD_SPOT_FRACTIONS = [0.11, 0.6, 0.845];
const LAP_CHECKPOINTS = [0.25, 0.5, 0.75];
function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
}
function resampleCentreline() {
  const raw = [];
  const n = TRACK_CONTROL.length, SUB = 40;
  for (let i = 0; i < n; i += 1) {
    const p0 = TRACK_CONTROL[(i + n - 1) % n], p1 = TRACK_CONTROL[i], p2 = TRACK_CONTROL[(i + 1) % n], p3 = TRACK_CONTROL[(i + 2) % n];
    for (let k = 0; k < SUB; k += 1) raw.push(catmullRom(p0, p1, p2, p3, k / SUB));
  }
  raw.push(raw[0].slice());
  const cum = [0];
  for (let i = 1; i < raw.length; i += 1) cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const length = cum[cum.length - 1];
  const rawAt = (dist) => {
    const d = ((dist % length) + length) % length;
    let lo = 0, hi = raw.length - 1;
    while (lo < hi - 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= d) lo = mid; else hi = mid; }
    const span = cum[hi] - cum[lo], f = span > 0 ? (d - cum[lo]) / span : 0;
    return [raw[lo][0] + (raw[hi][0] - raw[lo][0]) * f, raw[lo][1] + (raw[hi][1] - raw[lo][1]) * f];
  };
  let base = 0, best = Infinity;
  for (let i = 0; i < raw.length; i += 1) {
    const d = Math.hypot(raw[i][0] - TRACK.startLineX, raw[i][1] - 171);
    if (d < best) { best = d; base = cum[i]; }
  }
  const count = TRACK.samples, points = [];
  for (let i = 0; i < count; i += 1) points.push(rawAt(base + (length * i) / count));
  return { points, length };
}
function buildTrack() {
  const { points, length } = resampleCentreline();
  const count = TRACK.samples, stepLen = length / count;
  const samples = points.map((p, i) => {
    const a = points[(i + count - 1) % count], b = points[(i + 1) % count];
    let tx = b[0] - a[0], ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    tx /= l; ty /= l;
    return { x: p[0], y: p[1], tx, ty, nx: -ty, ny: tx, angle: Math.atan2(ty, tx), s: i / count, curve: 0 };
  });
  const SPAN = 6;
  for (let i = 0; i < count; i += 1) {
    const before = samples[(i - SPAN + count) % count].angle, after = samples[(i + SPAN) % count].angle;
    samples[i].curve = wrapAngle(after - before) / (SPAN * 2 * stepLen);
  }
  const start = samples[0];
  const gridSlots = [];
  for (const row of GRID_ROWS) {
    for (const lat of row.lat) {
      const back = row.back + (lat < 0 ? -3 : 3);
      const idx = ((Math.round(-back / stepLen) % count) + count) % count;
      const p = samples[idx];
      gridSlots.push({ x: p.x + p.nx * lat, y: p.y + p.ny * lat, heading: p.angle, s: (((idx / count) + 1) % 1), idx, lat, back });
    }
  }
  const pods = [];
  for (let spot = 0; spot < POD_SPOT_FRACTIONS.length; spot += 1) {
    const idx = Math.round(POD_SPOT_FRACTIONS[spot] * count) % count, p = samples[idx];
    for (let lane = 0; lane < POD.lateral.length; lane += 1) {
      const lat = POD.lateral[lane];
      pods.push({
        id: spot * POD.lateral.length + lane, spot, lane, idx, lat,
        x: p.x + p.nx * lat, y: p.y + p.ny * lat, active: true, timer: 0, phase: (spot * 1.7 + lane * 2.1) % 6.283,
      });
    }
  }
  const nearSample = (target) => {
    let bi = 0, bd = Infinity;
    for (let i = 0; i < count; i += 1) {
      const d = Math.hypot(samples[i].x - target[0], samples[i].y - target[1]);
      if (d < bd) { bd = d; bi = i; }
    }
    return bi;
  };
  const entryIdx = nearSample(SHORTCUT_ENTRY_TARGET), exitIdx = nearSample(SHORTCUT_EXIT_TARGET);
  const ep = samples[entryIdx], xp = samples[exitIdx];
  const ax = ep.x + ep.nx * TRACK.surfaceHalf, ay = ep.y + ep.ny * TRACK.surfaceHalf;
  const bx = xp.x + xp.nx * TRACK.surfaceHalf, by = xp.y + xp.ny * TRACK.surfaceHalf;
  const rawLen = Math.hypot(bx - ax, by - ay);
  const shortcut = {
    ax, ay, bx, by, dx: (bx - ax) / rawLen, dy: (by - ay) / rawLen,
    nx: -(by - ay) / rawLen, ny: (bx - ax) / rawLen, len: rawLen,
    sEntry: entryIdx / count, sExit: exitIdx / count, entryIdx, exitIdx, half: SOIL.half,
  };
  const track = {
    samples, count, length, stepLen, start, gridSlots, pods, shortcut,
    projectShortcut: (x, y) => projectShortcut(track, x, y),
    nearestGlobal: (x, y) => nearestGlobal(track, x, y),
    locate: (kart) => locateKart(track, kart),
    resetKart: (kart) => resetKartToTrack(track, kart),
  };
  return track;
}
function projectShortcut(track, x, y) {
  const sc = track.shortcut;
  const u = ((x - sc.ax) * sc.dx + (y - sc.ay) * sc.dy) / sc.len;
  const px = sc.ax + sc.dx * (u * sc.len), py = sc.ay + sc.dy * (u * sc.len);
  return { u, d: Math.hypot(x - px, y - py), px, py };
}
function nearestIdx(track, x, y, hint) {
  const { samples, count } = track;
  if (hint >= 0 && hint < count) {
    let bi = hint, bd = Infinity;
    for (let o = -14; o <= 14; o += 1) {
      const i = (hint + o + count) % count, p = samples[i];
      const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (d < bd) { bd = d; bi = i; }
    }
    if (bd < 190 * 190) return bi;
  }
  return nearestGlobal(track, x, y);
}
function nearestGlobal(track, x, y) {
  let bi = 0, bd = Infinity;
  for (let i = 0; i < track.count; i += 1) {
    const p = track.samples[i];
    const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d < bd) { bd = d; bi = i; }
  }
  return bi;
}
function locateKart(track, k) {
  const sc = projectShortcut(track, k.x, k.y);
  let idx = nearestIdx(track, k.x, k.y, k.trackIdx);
  let p = track.samples[idx];
  let lat = (k.x - p.x) * p.nx + (k.y - p.y) * p.ny;
  if (!k.onShortcut && lat > TRACK.surfaceHalf - 6 && sc.u > -0.14 && sc.u < 0.4 && sc.d < SOIL.half + 4) {
    k.onShortcut = true;
    k.trackIdx = track.shortcut.entryIdx;
  }
  if (k.onShortcut) {
    const onRibbon = Math.abs(lat) < TRACK.surfaceHalf + 2;
    if (sc.u > 0.975 && onRibbon) { k.onShortcut = false; k.trackIdx = track.shortcut.exitIdx; }
    else if (sc.u < -0.02 && onRibbon) { k.onShortcut = false; k.trackIdx = idx; }
    else if (sc.u > 1.12) { k.onShortcut = false; k.trackIdx = track.shortcut.exitIdx; }
  }
  if (k.onShortcut) {
    if (sc.d > SOIL.clamp) {
      const inv = 1 / (sc.d || 1);
      k.x = sc.px + (k.x - sc.px) * inv * SOIL.clamp;
      k.y = sc.py + (k.y - sc.py) * inv * SOIL.clamp;
      k.speed *= 0.992;
    }
    const u = clamp(sc.u, 0, 1);
    k.s = track.shortcut.sEntry + u * (track.shortcut.sExit - track.shortcut.sEntry);
    k.lat = 0; k.soilD = sc.d; k.soilU = sc.u;
    k.surface = sc.d <= SOIL.furrowHalf ? 'furrow' : sc.d <= SOIL.looseFrom ? 'soilEdge' : 'soil';
    k.speedFactor = sc.d <= SOIL.furrowHalf ? SOIL.furrowFactor : sc.d <= SOIL.looseFrom ? SOIL.edgeFactor : SOIL.looseFactor;
    k.offTrack = true;
    k.curvature = track.samples[track.shortcut.entryIdx].curve * 0.2;
    return k;
  }
  const scTrack = track.shortcut;
  const nearEntryMouth = k.s > scTrack.sEntry - 0.034 && k.s < scTrack.sEntry + 0.03;
  const nearExitMouth = k.s > scTrack.sExit - 0.03 && k.s < scTrack.sExit + 0.034;
  const innerOpen = lat > 0 && (nearEntryMouth || nearExitMouth);
  const limit = innerOpen ? TRACK.barrierLat + 22 : TRACK.barrierLat;
  const clamped = clamp(lat, -limit, limit);
  if (clamped !== lat) {
    k.x += p.nx * (clamped - lat);
    k.y += p.ny * (clamped - lat);
    k.speed *= 0.988;
    lat = clamped;
  }
  const along = ((k.x - p.x) * p.tx + (k.y - p.y) * p.ty) / track.length;
  k.trackIdx = idx;
  k.s = (((idx / track.count) + along) % 1 + 1) % 1;
  k.lat = lat; k.soilD = 0; k.soilU = 0; k.curvature = p.curve;
  if (Math.abs(lat) <= TRACK.offTrackAt) { k.surface = 'track'; k.speedFactor = 1; k.offTrack = false; }
  else { k.surface = 'grass'; k.speedFactor = KART.offTrackFactor; k.offTrack = true; }
  return k;
}
function resetKartToTrack(track, k, invulnerable = 1.2) {
  const idx = nearestGlobal(track, k.x, k.y), p = track.samples[idx];
  k.x = p.x; k.y = p.y; k.heading = p.angle; k.slip = 0; k.speed = 0;
  k.drifting = false; k.driftDir = 0; k.driftCharge = 0; k.driftTier = 0; k.driftCooldown = 0; k.spin = 0;
  k.onShortcut = false; k.trackIdx = idx; k.s = idx / track.count; k.lat = 0;
  k.surface = 'track'; k.speedFactor = 1; k.offTrack = false;
  k.invuln = Math.max(k.invuln, invulnerable);
  return k;
}
