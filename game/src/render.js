// render.js — dynamic layer: scenery blit, koi, pods, trails, hornets, six karts with flames and
// shields, particles, fireflies and vignette, drawn in the scaled 1280x720 virtual transform.
function roundRect(c, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + q, y); c.lineTo(x + w - q, y); c.quadraticCurveTo(x + w, y, x + w, y + q);
  c.lineTo(x + w, y + h - q); c.quadraticCurveTo(x + w, y + h, x + w - q, y + h); c.lineTo(x + q, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - q); c.lineTo(x, y + q); c.quadraticCurveTo(x, y, x + q, y); c.closePath();
}
function hexA(hex, a) {
  if (hex.startsWith('rgb')) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
function createRenderer(canvas, track) {
  const c = canvas.getContext('2d'), sc = createScenery(track), view = { scale: 1, x: 0, y: 0, ratio: 1 };
  const camera = { mode: 'full', zoom: 1, targetZoom: 1, cx: FIELD.width / 2, cy: FIELD.height / 2, chaseZoom: 1.6, anchorY: 420, lookAhead: 28 };
  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(1, Math.round(window.innerWidth * ratio)), h = Math.max(1, Math.round(window.innerHeight * ratio));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    view.ratio = ratio; view.scale = Math.min(w / FIELD.width, h / FIELD.height);
    view.x = (w - FIELD.width * view.scale) / 2; view.y = (h - FIELD.height * view.scale) / 2;
  }
  window.addEventListener('resize', resize); resize();
  function beginWorld(sx = 0, sy = 0) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = PALETTE.night; c.fillRect(0, 0, canvas.width, canvas.height);
    // Clip to the 1280x720 virtual frame so the zoomed world never spills into letterbox bars.
    c.save(); c.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    c.beginPath(); c.rect(0, 0, FIELD.width, FIELD.height); c.clip();
    const z = camera.zoom, cx = camera.cx, cy = camera.cy;
    c.setTransform(view.scale * z, 0, 0, view.scale * z, view.x + (640 - cx * z + sx) * view.scale, view.y + (360 - cy * z + sy) * view.scale);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  }
  function beginOverlay() { c.setTransform(view.scale, 0, 0, view.scale, view.x, view.y); }
  function clampCenter(tx, ty, z) {
    const hw = FIELD.width / (2 * z), hh = FIELD.height / (2 * z);
    return [clamp(tx, hw, FIELD.width - hw), clamp(ty, hh, FIELD.height - hh)];
  }
  function desiredChaseCenter(race, z) {
    const p = race.player, dx = Math.cos(p.heading || 0), dy = Math.sin(p.heading || 0);
    const tx = p.x + dx * camera.lookAhead;
    const ty = p.y + dy * camera.lookAhead + (360 - camera.anchorY) / z;
    return clampCenter(tx, ty, z);
  }
  function snapCamera(race) {
    if (camera.mode === 'chase') {
      camera.zoom = camera.chaseZoom; camera.targetZoom = camera.chaseZoom;
      const [cx, cy] = desiredChaseCenter(race, camera.zoom);
      camera.cx = cx; camera.cy = cy;
    } else {
      camera.zoom = 1; camera.targetZoom = 1; camera.cx = FIELD.width / 2; camera.cy = FIELD.height / 2;
    }
  }
  function setCameraMode(mode, race, snap = true) {
    camera.mode = mode === 'chase' ? 'chase' : 'full';
    camera.targetZoom = camera.mode === 'chase' ? camera.chaseZoom : 1;
    if (snap) snapCamera(race);
  }
  function updateCamera(dt, race) {
    if (!race) return;
    if (camera.mode === 'chase') {
      const kz = 1 - Math.exp(-dt * 10);
      camera.zoom += (camera.chaseZoom - camera.zoom) * kz;
      if (Math.abs(camera.zoom - camera.chaseZoom) < 0.0005) camera.zoom = camera.chaseZoom;
      const [tx, ty] = desiredChaseCenter(race, camera.zoom);
      const kc = 1 - Math.exp(-dt * 8);
      camera.cx += (tx - camera.cx) * kc; camera.cy += (ty - camera.cy) * kc;
      const [cx, cy] = clampCenter(camera.cx, camera.cy, camera.zoom);
      camera.cx = cx; camera.cy = cy;
    } else {
      const k = 1 - Math.exp(-dt * 12);
      camera.zoom += (1 - camera.zoom) * k;
      camera.cx += (FIELD.width / 2 - camera.cx) * k; camera.cy += (FIELD.height / 2 - camera.cy) * k;
      if (Math.abs(camera.zoom - 1) < 0.001 && Math.abs(camera.cx - FIELD.width / 2) < 0.01) { camera.zoom = 1; camera.cx = FIELD.width / 2; camera.cy = FIELD.height / 2; }
    }
  }
  function drawWorld(race, fx, opt = {}) {
    const time = opt.time ?? 0;
    beginWorld(fx ? fx.shakeX : 0, fx ? fx.shakeY : 0);
    c.drawImage(sc.canvas, 0, 0);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < LANTERNS.length; i += 1) {
      const [lx, ly, s] = LANTERNS[i], f = 0.5 + 0.5 * Math.sin(time * (2.1 + (i % 3) * 0.4) + i * 1.7), r = (32 + f * 14) * s;
      const g = c.createRadialGradient(lx, ly, 1, lx, ly, r); g.addColorStop(0, `rgba(255,184,96,${0.12 + f * 0.1})`); g.addColorStop(1, 'rgba(255,170,80,0)');
      c.fillStyle = g; c.beginPath(); c.arc(lx, ly, r, 0, 6.2832); c.fill();
    }
    const gh = 0.5 + 0.5 * Math.sin(time * 1.3), gg = c.createRadialGradient(GLASSHOUSE.x, GLASSHOUSE.y, 20, GLASSHOUSE.x, GLASSHOUSE.y, 210);
    gg.addColorStop(0, `rgba(255,190,100,${0.06 + gh * 0.05})`); gg.addColorStop(1, 'rgba(255,180,90,0)');
    c.fillStyle = gg; c.fillRect(GLASSHOUSE.x - 220, GLASSHOUSE.y - 220, 440, 440); c.restore();
    drawPondLife(c, time);
    if (opt.dimWorld) { c.fillStyle = 'rgba(5,12,20,0.45)'; c.fillRect(0, 0, FIELD.width, FIELD.height); }
    if (opt.showPods !== false) for (const pod of race.pods) drawPod(c, pod, time);
    if (fx) drawTrails(c, fx);
    if (fx) drawParticles(c, fx, true);
    for (const h of race.hornets) drawHornet(c, h, time);
    for (const kart of [...race.karts].sort((a, b) => a.y - b.y)) drawKart(c, kart, time);
    if (fx) { drawParticles(c, fx, false); drawFireflies(c, fx, time); }
    if (opt.warmOverlay) drawWarmOverlay(c, opt.warmOverlay);
    drawVignette(c);
    if (fx && fx.flash > 0) { c.fillStyle = `rgba(255,244,220,${fx.flash * 0.25})`; c.fillRect(0, 0, FIELD.width, FIELD.height); }
    c.restore();
  }
  return { ctx: c, view, camera, resize, beginWorld, beginOverlay, drawWorld, setCameraMode, snapCamera, updateCamera };
}
function drawWarmOverlay(c, s) {
  const g = c.createRadialGradient(420, 430, 60, 560, 400, 760);
  g.addColorStop(0, `rgba(255,176,96,${0.26 * s})`); g.addColorStop(0.5, `rgba(210,120,70,${0.13 * s})`); g.addColorStop(1, `rgba(20,24,44,${0.3 * s})`);
  c.fillStyle = g; c.fillRect(0, 0, FIELD.width, FIELD.height);
}
function drawPondLife(c, time) {
  const { x, y, rx, ry } = POND;
  c.save(); c.beginPath(); c.ellipse(x, y, rx - 8, ry - 8, 0, 0, 6.2832); c.clip();
  const fish = [['#e8733a', '#fff1dd', 0.42, 0.4, 0.62, 0.5, 1], ['#f2ebdf', '#e8733a', -0.33, 2.6, 0.7, 0.42, 0.86]];
  for (const [col, spot, spd, ph, a, b, s] of fish) {
    const ang = time * spd * 0.55 + ph, fx = x + Math.cos(ang) * rx * a, fy = y + Math.sin(ang) * ry * b;
    const hd = Math.atan2(Math.cos(ang) * ry * b * spd, -Math.sin(ang) * rx * a * spd), wg = Math.sin(time * 5 + ph) * 0.35;
    c.save(); c.translate(fx, fy); c.rotate(hd); c.scale(s, s); c.globalAlpha = 0.88;
    c.fillStyle = col; c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(-16, -5 + wg * 4, -20, -4 + wg * 6); c.quadraticCurveTo(-15, wg * 2, -20, 4 + wg * 6); c.quadraticCurveTo(-16, 5 + wg * 4, -10, 0); c.fill();
    c.beginPath(); c.ellipse(0, 0, 12, 4.6, 0, 0, 6.2832); c.fill();
    c.fillStyle = spot; c.beginPath(); c.ellipse(3, -1, 4, 2.4, 0.3, 0, 6.2832); c.fill(); c.beginPath(); c.ellipse(-4, 1.4, 2.6, 1.8, -0.3, 0, 6.2832); c.fill();
    ell(c, 2, 4.4, 3, 1.6, 0.5, 'rgba(255,255,255,0.28)'); ell(c, 2, -4.4, 3, 1.6, -0.5, 'rgba(255,255,255,0.28)');
    c.restore();
  }
  c.restore();
}
function drawPod(c, pod, time) {
  const { x, y } = pod;
  if (!pod.active) {
    const p = clamp(1 - pod.timer / 5, 0, 1);
    c.save(); c.globalAlpha = 0.55 + p * 0.4; c.strokeStyle = '#7fc08a'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, y + 4); c.quadraticCurveTo(x + 3, y - 2 - p * 6, x + 7, y - 6 - p * 10); c.stroke();
    ell(c, x + 7, y - 6 - p * 10, 4.2, 2.2, -0.6, '#9bd7a3'); c.restore(); return;
  }
  const bob = Math.sin(time * 2.6 + pod.phase) * 2, pu = 0.72 + 0.28 * Math.sin(time * 3.4 + pod.phase);
  c.save(); c.translate(x, y + bob);
  const aura = c.createRadialGradient(0, 0, 2, 0, 0, 27);
  aura.addColorStop(0, `rgba(255,232,140,${0.5 * pu})`); aura.addColorStop(0.5, `rgba(180,240,160,${0.22 * pu})`); aura.addColorStop(1, 'rgba(150,230,160,0)');
  c.fillStyle = aura; c.beginPath(); c.arc(0, 0, 27, 0, 6.2832); c.fill();
  ell(c, -9, 6, 6, 3.2, 0.5, '#5fa26a'); ell(c, 9, 6, 6, 3.2, -0.5, '#5fa26a');
  const sh = c.createRadialGradient(-3, -4, 1, 0, 0, 11); sh.addColorStop(0, '#fffbe6'); sh.addColorStop(0.45, '#ffe27a'); sh.addColorStop(1, '#d98a2f');
  c.fillStyle = sh; c.beginPath(); c.ellipse(0, 0, 9, 10.5, 0, 0, 6.2832); c.fill(); c.strokeStyle = '#7a4a1e'; c.lineWidth = 1.6; c.stroke();
  c.strokeStyle = 'rgba(184,137,62,0.95)'; c.lineWidth = 1.8; c.beginPath(); c.ellipse(0, 1, 8.6, 3.2, 0, 0, Math.PI); c.stroke();
  circ(c, -3.6, -4.4, 1.1, 'rgba(255,255,255,0.85)'); c.restore();
}
function drawTrails(c, fx) {
  c.save(); c.lineCap = 'round';
  for (const t of fx.trails) {
    const k = t.life / t.maxLife; c.strokeStyle = t.color; c.globalAlpha = t.alpha * k * k; c.lineWidth = 3.8;
    c.beginPath(); c.moveTo(t.px, t.py); c.lineTo(t.x, t.y); c.stroke();
  }
  c.restore();
}
function drawHornet(c, h, time) {
  c.save();
  const g = c.createRadialGradient(h.x, h.y, 1, h.x, h.y, 20); g.addColorStop(0, 'rgba(255,214,130,0.7)'); g.addColorStop(0.5, 'rgba(255,150,70,0.25)'); g.addColorStop(1, 'rgba(255,120,60,0)');
  c.fillStyle = g; c.beginPath(); c.arc(h.x, h.y, 20, 0, 6.2832); c.fill();
  c.translate(h.x, h.y); c.rotate(h.angle);
  const fl = Math.sin(time * 46) * 0.35;
  ell(c, -1, -7, 7, 3, -0.5 + fl, 'rgba(240,250,255,0.5)'); ell(c, -1, 7, 7, 3, 0.5 - fl, 'rgba(240,250,255,0.5)');
  quadPath(c, [[14, 0], [7, -2], [7, 2]]); c.fillStyle = '#2a2018'; c.fill();
  ell(c, 0, 0, 9, 4.6, 0, '#ffb347');
  c.strokeStyle = '#3a2414'; c.lineWidth = 2; c.beginPath(); c.moveTo(-1, -4); c.lineTo(-1, 4); c.moveTo(3.5, -3.5); c.lineTo(3.5, 3.5); c.stroke();
  circ(c, 6.5, 0, 2.4, '#fff3cf'); c.restore();
}
function drawKart(c, k, time) {
  const S = 1.14, d = k.driver;
  c.save(); c.translate(k.x + 4, k.y + 5); c.rotate(k.heading); c.scale(S, S);
  c.fillStyle = 'rgba(2,7,11,0.45)'; c.beginPath(); c.ellipse(0, 0, 25, 16, 0, 0, 6.2832); c.fill(); c.restore();
  c.save(); c.translate(k.x, k.y); c.rotate(k.heading); c.scale(S, S);
  if (k.boostTime > 0 && !k.finished) drawBoostFlames(c, k, time);
  const st = (k.steerVisual || 0) * 0.5;
  for (const [wx, wy, front] of [[14, -12, 1], [14, 12, 1], [-12, -12, 0], [-12, 12, 0]]) {
    c.save(); c.translate(wx, wy); if (front) c.rotate(st);
    ell(c, 0, 0, 6.4, 4.6, 0, '#12161c'); c.strokeStyle = 'rgba(8,10,14,0.9)'; c.lineWidth = 1; c.stroke();
    circ(c, 0, 0, 2.4, '#d2a04a'); circ(c, 0, 0, 1, '#7c5a22'); circ(c, -1.6, -1.4, 1, 'rgba(255,255,255,0.4)'); c.restore();
  }
  c.fillStyle = d.trim; roundRect(c, -16, -8.5, 30, 17, 5); c.fill();
  c.fillStyle = d.body; roundRect(c, -10, -11.5, 19, 4.6, 2); c.fill(); roundRect(c, -10, 6.9, 19, 4.6, 2); c.fill();
  c.strokeStyle = 'rgba(18,14,10,0.75)'; c.lineWidth = 1.1; roundRect(c, -10, -11.5, 19, 4.6, 2); c.stroke(); roundRect(c, -10, 6.9, 19, 4.6, 2); c.stroke();
  c.fillStyle = d.nose; c.fillRect(-7, -10.6, 4, 3); c.fillRect(-7, 7.6, 4, 3);
  c.fillStyle = d.body; roundRect(c, -13, -7.4, 29, 14.8, 5); c.fill(); c.strokeStyle = 'rgba(22,16,12,0.85)'; c.lineWidth = 1.3; c.stroke();
  c.fillStyle = d.nose; roundRect(c, -10, -2.2, 23, 4.4, 2); c.fill();
  c.beginPath(); c.moveTo(12, -6.2); c.quadraticCurveTo(21, -4.2, 24, 0); c.quadraticCurveTo(21, 4.2, 12, 6.2); c.closePath(); c.fill(); c.lineWidth = 1.2; c.stroke();
  ell(c, 16.5, -2, 4.6, 1.5, -0.15, 'rgba(255,255,255,0.34)');
  circ(c, 19.6, -4.2, 2.1, '#fff2bd'); circ(c, 19.6, 4.2, 2.1, '#fff2bd');  // headlights
  c.fillStyle = (k.brakeLight || 0) > 0.5 ? '#ff5a3c' : '#a33322'; circ(c, -15.2, -5.4, 1.7, c.fillStyle); circ(c, -15.2, 5.4, 1.7, c.fillStyle);
  for (const ey of [-3.2, 3.2]) { circ(c, -17.5, ey, 2.1, '#8d95a0'); c.strokeStyle = '#2a2f36'; c.lineWidth = 1; c.beginPath(); c.arc(-17.5, ey, 2.1, 0, 6.2832); c.stroke(); circ(c, -18.1, ey, 1.1, '#262b31'); }
  c.fillStyle = d.trim; roundRect(c, -9.5, -7, 10, 14, 4); c.fill();
  circ(c, -3.2, 0, 6.2, d.helmet); c.strokeStyle = 'rgba(20,16,12,0.85)'; c.lineWidth = 1.2; c.beginPath(); c.arc(-3.2, 0, 6.2, 0, 6.2832); c.stroke();
  c.strokeStyle = d.helmetBand; c.lineWidth = 1.7; c.beginPath(); c.arc(-3.2, 0, 4.2, -1.1, 1.1); c.stroke();
  c.fillStyle = '#16202b'; roundRect(c, 0.4, -4.2, 3.4, 8.4, 2); c.fill();
  c.fillStyle = 'rgba(160,220,240,0.55)'; roundRect(c, 1, -3.4, 1.2, 3.2, 0.8); c.fill();
  circ(c, 8.2, 0, 4.9, d.numberBg); c.strokeStyle = 'rgba(24,18,12,0.8)'; c.lineWidth = 1; c.beginPath(); c.arc(8.2, 0, 4.9, 0, 6.2832); c.stroke();
  TM(c, String(k.number), 8.2, 0.4, 7.5, d.numberInk);
  c.fillStyle = d.trim; roundRect(c, -21.5, -11.5, 4.4, 23, 2); c.fill();
  c.fillStyle = d.nose; c.fillRect(-21, -11.5, 1.6, 23);
  c.fillStyle = '#d2a04a'; c.fillRect(-17.6, -8, 2.2, 2.2); c.fillRect(-17.6, 5.8, 2.2, 2.2);
  c.restore();
  if (k.shield > 0) drawShield(c, k, time);
  if (k.isPlayer) drawPlayerMarker(c, k, time);
  if (k.drifting || k.driftCharge > 0.05) drawDriftMeter(c, k);
  if (k.invuln > 0 && k.spin <= 0 && !k.finished) {
    const pu = 0.5 + 0.5 * Math.sin(time * 16);
    c.strokeStyle = `rgba(246,236,214,${0.16 + pu * 0.18})`; c.lineWidth = 1.5; c.beginPath(); c.arc(k.x, k.y, 23 + pu * 2, 0, 6.2832); c.stroke();
  }
  if (k.spin > 0) {
    const pu = 0.5 + 0.5 * Math.sin(time * 18);
    c.save();
    // amber/orange shock ring + rotating dashes so a spin-out reads beside the cyan shield.
    const rg = c.createRadialGradient(k.x, k.y, 16, k.x, k.y, 52);
    rg.addColorStop(0, 'rgba(255,170,70,0)'); rg.addColorStop(0.7, 'rgba(255,150,60,0.32)'); rg.addColorStop(1, 'rgba(255,120,40,0)');
    c.fillStyle = rg; c.beginPath(); c.arc(k.x, k.y, 52, 0, 6.2832); c.fill();
    c.strokeStyle = `rgba(255,176,74,${0.72 + 0.26 * pu})`; c.lineWidth = 5; c.setLineDash([12, 8]); c.lineDashOffset = -time * 46;
    c.beginPath(); c.arc(k.x, k.y, 36 + pu * 2.5, 0, 6.2832); c.stroke(); c.setLineDash([]);
    c.lineCap = 'round';
    for (let i = 0; i < 8; i += 1) {
      const a = -time * 6 + (i / 8) * 6.283, r0 = 42 + (i % 2) * 4, r1 = r0 + 10;
      c.strokeStyle = i % 2 ? '#ffd77a' : '#ff8a45'; c.lineWidth = 3.6;
      c.beginPath(); c.moveTo(k.x + Math.cos(a) * r0, k.y + Math.sin(a) * r0); c.lineTo(k.x + Math.cos(a) * r1, k.y + Math.sin(a) * r1); c.stroke();
    }
    for (let i = 0; i < 6; i += 1) {
      const a = time * 9 + (i / 6) * 6.283, sx = k.x + Math.cos(a) * 30, sy = k.y + Math.sin(a) * 16 - 16;
      c.save(); c.translate(sx, sy); c.rotate(a * 1.4); c.fillStyle = i % 2 ? '#ffe27a' : '#ffb347'; c.strokeStyle = 'rgba(40,22,10,0.8)'; c.lineWidth = 1.2;
      c.beginPath();
      for (let s = 0; s < 8; s += 1) { const ang = (s / 8) * 6.283, rr = s % 2 ? 2.2 : 5.2, px = Math.cos(ang) * rr, py = Math.sin(ang) * rr; if (s) c.lineTo(px, py); else c.moveTo(px, py); }
      c.closePath(); c.fill(); c.stroke(); c.restore();
    }
    for (let i = 0; i < 3; i += 1) {
      const a = -time * 5 + i * 2.1, rr = 21 + i * 5;
      c.fillStyle = `rgba(232,222,204,${0.16 + pu * 0.12})`; c.beginPath(); c.arc(k.x + Math.cos(a) * rr, k.y + Math.sin(a) * rr * 0.6 - 4, 6 + i * 2, 0, 6.2832); c.fill();
    }
    c.restore();
  }
}
function drawBoostFlames(c, k, time) {
  const tier = clamp(k.boostTier || 1, 1, 3), ff = k.boostKind === 'firefly' || k.boostKind === 'rocket';
  const cols = ff ? ['#fff8d6', '#ffd15c', '#ff8a2e', '#c9431c']
    : [['#e8fbff', '#8fe6ff', '#3aa9e8', '#1b5f9e'], ['#fff7d8', '#ffd066', '#ff9a3c', '#b84a1e'], ['#fff0e0', '#ff9a5a', '#e0442c', '#7c1c12']][tier - 1];
  const fl = 0.8 + 0.2 * Math.sin(time * 44 + k.index * 1.9), len = (ff ? 38 : 24 + tier * 6) * fl;
  const halo = c.createRadialGradient(-27, 0, 2, -27, 0, len * 0.9 + 15);
  halo.addColorStop(0, hexA(cols[1], 0.5)); halo.addColorStop(0.5, hexA(cols[2], 0.24)); halo.addColorStop(1, hexA(cols[2], 0));
  c.fillStyle = halo; c.beginPath(); c.arc(-27, 0, len * 0.9 + 15, 0, 6.2832); c.fill();
  for (const ey of [-3.4, 3.4]) {
    const wb = Math.sin(time * 52 + k.index * 2 + ey) * 1.3;
    const flame = (col, w, l, m) => {
      c.fillStyle = col; c.beginPath(); c.moveTo(-19, ey - w);
      c.quadraticCurveTo(-23 - len * 0.5, ey - w * 0.78, -19 - len * l, ey + wb * m);
      c.quadraticCurveTo(-23 - len * 0.5, ey + w * 0.78, -19, ey + w); c.closePath(); c.fill();
    };
    flame(cols[3], 4.4, 1, 1); flame(cols[2], 3.3, 0.8, 0.7); flame(cols[1], 2.3, 0.55, 0.5);
    quadPath(c, [[-19, ey - 1.3], [-19 - len * 0.3, ey + wb * 0.3], [-19, ey + 1.3]]); c.fillStyle = cols[0]; c.fill();
  }
  c.save(); c.globalCompositeOperation = 'lighter'; ell(c, -21, 0, 5, 7.5, 0, hexA(cols[0], 0.7)); c.restore();
  c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = cols[1]; c.lineWidth = 2; c.lineCap = 'round';
  for (let i = 0; i < 4; i += 1) {
    const off = (i - 1.5) * 7.5, l = 20 + i * 5 + len * 0.35, ph = (time * 190 + i * 37) % 26;
    c.globalAlpha = 0.28 + 0.25 * fl; c.beginPath(); c.moveTo(-26 - ph, off * 0.9); c.lineTo(-26 - ph - l, off * 0.9); c.stroke();
  }
  c.restore();
}
function drawShield(c, k, time) {
  const r = 27;
  c.save(); c.translate(k.x, k.y);
  const g = c.createRadialGradient(-6, -8, 3, 0, 0, r);
  g.addColorStop(0, 'rgba(210,252,250,0.24)'); g.addColorStop(0.65, 'rgba(120,226,224,0.14)'); g.addColorStop(1, 'rgba(70,180,190,0.42)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.fill();
  c.strokeStyle = 'rgba(160,244,240,0.85)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, r - 4.5, -2.4, -1.35); c.stroke();
  for (let i = 0; i < 3; i += 1) { const a = time * 1.9 + (i / 3) * 6.283; circ(c, Math.cos(a) * (r - 3), Math.sin(a) * (r - 3), 2.4, i ? 'rgba(150,240,236,0.75)' : 'rgba(230,255,253,0.9)'); }
  c.strokeStyle = '#f6ecd6'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, r + 4, -Math.PI / 2, -Math.PI / 2 + clamp(k.shield / 6, 0, 1) * Math.PI * 2); c.stroke();
  c.restore();
}
function drawPlayerMarker(c, k, time) {
  c.save(); c.translate(k.x, k.y - 35 + Math.sin(time * 4.5) * 1.8);
  quadPath(c, [[0, 9], [-8, -3], [8, -3]]); c.fillStyle = 'rgba(8,14,20,0.55)'; c.fill();
  quadPath(c, [[0, 7], [-7, -3], [7, -3]]); c.fillStyle = '#f3e7cd'; c.fill(); c.strokeStyle = '#c8432c'; c.lineWidth = 2; c.stroke();
  c.restore();
}
function drawDriftMeter(c, k) {
  const w = 68, h = 18, x = k.x - w / 2, y = k.y - 66, tiers = DRIFT.tiers, cols = DRIFT.tierColors;
  c.save(); c.fillStyle = 'rgba(6,12,18,0.92)'; roundRect(c, x - 6, y - 6, w + 12, h + 12, 7); c.fill();
  c.strokeStyle = k.driftTier > 0 ? '#ffe9b8' : 'rgba(243,231,205,0.88)'; c.lineWidth = 2; c.stroke();
  const gap = 3, sw = (w - gap * 2) / 3;
  for (let i = 0; i < 3; i += 1) {
    const sx = x + i * (sw + gap), lo = i ? tiers[i - 1] : 0, fill = clamp((k.driftCharge - lo) / (tiers[i] - lo), 0, 1);
    c.fillStyle = 'rgba(243,231,205,0.22)'; roundRect(c, sx, y, sw, h, 4); c.fill();
    if (fill > 0) {
      c.fillStyle = cols[i]; roundRect(c, sx, y, Math.max(5, sw * fill), h, 4); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.34)'; roundRect(c, sx + 1.5, y + 1.5, Math.max(2, sw * fill - 3), 4, 2); c.fill();
    }
  }
  c.restore();
}
function drawParticles(c, fx, back = false) {
  c.save();
  for (const p of fx.particles) {
    const isBack = p.kind === 'smoke' || p.kind === 'dust' || p.kind === 'clod';
    if (isBack !== back) continue;
    const k = clamp(p.life / p.maxLife, 0, 1);
    if (p.kind === 'smoke') {
      c.fillStyle = p.color; c.globalAlpha = k * 0.24;
      c.beginPath(); c.arc(p.x, p.y, p.size * 1.6, 0, TAU); c.fill(); c.globalAlpha = 1;
    } else if (p.kind === 'dust') {
      c.fillStyle = p.color; c.globalAlpha = k * 0.22;
      c.beginPath(); c.arc(p.x, p.y, p.size, 0, 6.2832); c.fill(); c.globalAlpha = 1;
    } else if (p.kind === 'spark') {
      c.strokeStyle = p.color; c.globalAlpha = Math.min(1, k * 1.5); c.lineWidth = p.size * 1.1; c.lineCap = 'round';
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.06, p.y - p.vy * 0.06); c.stroke();
      c.fillStyle = p.color; c.globalAlpha = Math.min(1, k * 0.5); c.beginPath(); c.arc(p.x, p.y, p.size * 1.15, 0, 6.2832); c.fill();
      c.globalAlpha = 1;
    } else if (p.kind === 'ember') {
      c.globalAlpha = Math.min(1, k * 1.4); c.fillStyle = p.color;
      const r = p.size * 1.15 * (0.6 + k * 0.6);
      c.beginPath(); c.arc(p.x, p.y, r, 0, 6.2832); c.fill();
      c.globalAlpha = Math.min(1, k * 0.22); c.beginPath(); c.arc(p.x, p.y, r * 1.9, 0, 6.2832); c.fill();
      c.globalAlpha = 1;
    } else if (p.kind === 'streak') {
      c.strokeStyle = p.color; c.globalAlpha = Math.min(1, k * 1.1); c.lineWidth = p.size; c.lineCap = 'round';
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + p.dirx * p.len, p.y + p.diry * p.len); c.stroke(); c.globalAlpha = 1;
    } else if (p.kind === 'clod') {
      c.fillStyle = p.color; c.globalAlpha = Math.min(1, k * 1.6); c.save(); c.translate(p.x, p.y); c.rotate(p.rot || 0); c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.8); c.restore(); c.globalAlpha = 1;
    } else if (p.kind === 'ring') {
      const r = p.r0 + (p.r1 - p.r0) * (1 - k);
      c.strokeStyle = p.color; c.globalAlpha = k * 0.85; c.lineWidth = 2.4 * k + 0.6; c.beginPath(); c.arc(p.x, p.y, Math.max(1, r), 0, 6.2832); c.stroke(); c.globalAlpha = 1;
    }
  }
  c.restore();
}
function drawFireflies(c, fx, time) {
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const f of fx.fireflies) {
    const x = f.x + Math.sin(time * f.sx + f.phase) * f.ax, y = f.y + Math.cos(time * f.sy + f.phase * 1.3) * f.ay;
    const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * f.rate * 2.1 + f.phase * 2)), r = f.size * 4.2, g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,238,150,${0.55 * a})`); g.addColorStop(0.45, `rgba(210,240,120,${0.22 * a})`); g.addColorStop(1, 'rgba(180,230,100,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill();
    circ(c, x, y, f.size * 0.75, `rgba(255,250,210,${0.85 * a})`);
  }
  c.restore();
}
function drawVignette(c) {
  const g = c.createRadialGradient(640, 380, 260, 640, 380, 760);
  g.addColorStop(0, 'rgba(2,7,12,0)'); g.addColorStop(0.65, 'rgba(2,7,12,0.22)'); g.addColorStop(1, 'rgba(2,7,12,0.68)');
  c.fillStyle = g; c.fillRect(0, 0, FIELD.width, FIELD.height);
}
