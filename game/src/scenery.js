// scenery.js — static midnight-garden diorama: track, curbs, hedges, glasshouse, pond, soil bed,
// flower beds and lanterns, painted once into an offscreen canvas for render.js to animate over.
const POND = { x: 640, y: 420, rx: 94, ry: 63 };
const GARDEN = { x: 1126, y: 556 };
const GLASSHOUSE = { x: 380, y: 395, w: 228, h: 150 };
const LANTERNS = [[398, 242, 1], [656, 286, 1], [800, 412, 1], [528, 524, 0.95], [236, 330, 0.95], [88, 634, 1.1], [966, 668, 1], [1198, 458, 1.05], [1034, 668, 1], [62, 116, 0.9], [292, 470, 0.85], [476, 532, 0.9]];
const TAU = 6.2832;
function rrPath(c, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + q, y); c.lineTo(x + w - q, y); c.quadraticCurveTo(x + w, y, x + w, y + q); c.lineTo(x + w, y + h - q);
  c.quadraticCurveTo(x + w, y + h, x + w - q, y + h); c.lineTo(x + q, y + h); c.quadraticCurveTo(x, y + h, x, y + h - q); c.lineTo(x, y + q); c.quadraticCurveTo(x, y, x + q, y); c.closePath();
}
function circ(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function ell(c, x, y, rx, ry, rot, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); }
function quadPath(c, q) { c.beginPath(); c.moveTo(q[0][0], q[0][1]); for (let k = 1; k < q.length; k += 1) c.lineTo(q[k][0], q[k][1]); c.closePath(); }
function ribbonPath(c, tr, half) {
  const { samples: s, count: n } = tr; c.beginPath();
  for (let i = 0; i < n; i += 1) { const p = s[i], x = p.x - p.nx * half, y = p.y - p.ny * half; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  for (let i = n - 1; i >= 0; i -= 1) { const p = s[i]; c.lineTo(p.x + p.nx * half, p.y + p.ny * half); }
  c.closePath();
}
function paintLawns(c, rng) {
  const w = FIELD.width, h = FIELD.height;
  c.fillStyle = PALETTE.lawnOuter; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i += 1) {
    const x = rng() * w, y = rng() * h, r = 60 + rng() * 150, g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rng() < 0.5 ? 'rgba(40,96,82,0.24)' : 'rgba(6,22,28,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const inf = c.createRadialGradient(530, 400, 60, 530, 400, 420);
  inf.addColorStop(0, '#1c4a3c'); inf.addColorStop(0.65, '#163d35'); inf.addColorStop(1, 'rgba(16,44,44,0)');
  c.fillStyle = inf; c.beginPath(); c.ellipse(520, 405, 390, 235, 0, 0, TAU); c.fill();
  c.lineWidth = 1;
  for (let i = 0; i < 900; i += 1) {
    const x = rng() * w, y = rng() * h; c.strokeStyle = rng() < 0.55 ? 'rgba(70,132,100,0.28)' : 'rgba(8,28,30,0.32)';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rng() - 0.5) * 3, y - 2 - rng() * 4); c.stroke();
  }
  for (let i = 0; i < 380; i += 1) circ(c, rng() * w, rng() * h, 0.6 + rng() * 1.1, rng() < 0.5 ? 'rgba(196,240,232,0.5)' : 'rgba(220,238,210,0.32)');
  c.save(); c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 8; c.shadowOffsetY = 4; c.fillStyle = '#2a3340';
  c.fillRect(0, 0, 12, h); c.fillRect(w - 14, 0, 14, h); c.fillRect(0, h - 12, w, 12); c.fillRect(0, 0, w, 8); c.restore();
}
function paintStoneWallBand(c, pts, w, rng) {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = 'rgba(2,8,12,0.5)'; c.lineWidth = w + 8; c.beginPath(); c.moveTo(pts[0][0] + 4, pts[0][1] + 5); for (const p of pts) c.lineTo(p[0] + 4, p[1] + 5); c.stroke();
  c.strokeStyle = '#363d47'; c.lineWidth = w; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts) c.lineTo(p[0], p[1]); c.stroke();
  for (let s = 0; s < pts.length - 1; s += 1) {
    const [x0, y0] = pts[s], [x1, y1] = pts[s + 1], steps = Math.max(1, Math.floor(Math.hypot(x1 - x0, y1 - y0) / (w * 0.55))), ang = Math.atan2(y1 - y0, x1 - x0);
    for (let k = 0; k < steps; k += 1) {
      const t = (k + 0.5) / steps, bw = w * (0.44 + rng() * 0.14), bh = w * (0.32 + rng() * 0.1), sh = 78 + Math.floor(rng() * 44);
      c.save(); c.translate(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t); c.rotate(ang + (rng() - 0.5) * 0.16);
      c.fillStyle = `rgb(${sh},${sh + 6},${sh + 14})`; rrPath(c, -bw / 2, -bh / 2, bw, bh, 3); c.fill();
      c.strokeStyle = 'rgba(14,18,24,0.55)'; c.lineWidth = 1; c.stroke();
      if (rng() < 0.5) ell(c, (rng() - 0.5) * bw * 0.5, -bh * 0.2 + rng() * bh * 0.3, bw * 0.22, bh * 0.2, rng() * 3, 'rgba(56,104,70,0.6)');
      c.fillStyle = 'rgba(190,204,214,0.2)'; c.fillRect(-bw * 0.36, -bh * 0.34, bw * 0.6, 1.4); c.restore();
    }
  }
  c.restore();
}
function paintGlasshouse(c, rng) {
  const { x, y, w, h } = GLASSHOUSE, L = x - w / 2, T = y - h / 2;
  const halo = c.createRadialGradient(x, y, 20, x, y, 230);
  halo.addColorStop(0, 'rgba(255,186,96,0.34)'); halo.addColorStop(0.45, 'rgba(255,160,78,0.16)'); halo.addColorStop(1, 'rgba(255,150,70,0)');
  c.fillStyle = halo; c.fillRect(x - 250, y - 240, 500, 480);
  c.fillStyle = 'rgba(2,8,12,0.55)'; rrPath(c, L + 8, T + 11, w, h, 16); c.fill();
  c.fillStyle = '#454d59'; rrPath(c, L - 10, T - 8, w + 20, h + 16, 16); c.fill();
  c.fillStyle = '#5f6876'; rrPath(c, L - 6, T - 4, w + 12, h + 8, 13); c.fill(); c.strokeStyle = '#2a313c'; c.lineWidth = 2; c.stroke();
  for (let s = 0; s < 3; s += 1) { c.fillStyle = s % 2 ? '#6c7583' : '#596270'; c.fillRect(x - 30 - s * 5, T + h + 4 + s * 5, 60 + s * 10, 6); c.strokeStyle = 'rgba(18,22,28,0.6)'; c.lineWidth = 1; c.strokeRect(x - 30 - s * 5, T + h + 4 + s * 5, 60 + s * 10, 6); }
  const rl = L + 8, rt = T + 10, rw = w - 16, rh = h - 20, ry = y - 2;
  const tg = c.createLinearGradient(0, rt, 0, ry); tg.addColorStop(0, '#8b4f2c'); tg.addColorStop(0.55, '#d98e45'); tg.addColorStop(1, '#ffd88f'); c.fillStyle = tg; c.fillRect(rl, rt, rw, ry - rt);
  const bg = c.createLinearGradient(0, ry, 0, rt + rh); bg.addColorStop(0, '#ffd183'); bg.addColorStop(0.45, '#d68741'); bg.addColorStop(1, '#7c4528'); c.fillStyle = bg; c.fillRect(rl, ry, rw, rt + rh - ry);
  const cols = 8, pw = rw / cols, ph = rh / 4;
  for (let i = 0; i < cols; i += 1) for (let r = 0; r < 4; r += 1) {
    const warm = rng(); c.fillStyle = warm < 0.33 ? `rgba(255,226,160,${0.08 + warm * 0.22})` : `rgba(120,62,28,${0.05 + warm * 0.18})`; c.fillRect(rl + i * pw + 1, rt + r * ph + 1, pw - 2, ph - 2);
  }
  c.strokeStyle = '#141b20'; c.lineWidth = 3; c.strokeRect(rl, rt, rw, rh);
  c.lineWidth = 3.2; for (let i = 1; i < cols; i += 1) { c.beginPath(); c.moveTo(rl + i * pw, rt); c.lineTo(rl + i * pw, rt + rh); c.stroke(); }
  c.lineWidth = 2; for (let r = 1; r < 4; r += 1) { c.beginPath(); c.moveTo(rl, rt + r * ph); c.lineTo(rl + rw, rt + r * ph); c.stroke(); }
  c.lineWidth = 5; c.beginPath(); c.moveTo(rl - 4, ry); c.lineTo(rl + rw + 4, ry); c.stroke();
  const cw = 62, ch = 54;
  c.fillStyle = '#12191e'; rrPath(c, x - cw / 2 - 4, y - ch / 2 - 4, cw + 8, ch + 8, 6); c.fill();
  const cg = c.createRadialGradient(x, y, 2, x, y, 36); cg.addColorStop(0, '#fff3cc'); cg.addColorStop(0.5, '#ffcd7c'); cg.addColorStop(1, '#b46c32');
  c.fillStyle = cg; rrPath(c, x - cw / 2, y - ch / 2, cw, ch, 4); c.fill(); c.strokeStyle = '#12191e'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(x, y - ch / 2); c.lineTo(x, y + ch / 2); c.moveTo(x - cw / 2, y); c.lineTo(x + cw / 2, y); c.stroke(); c.strokeRect(x - cw / 2 - 1, y - ch / 2 - 1, cw + 2, ch + 2);
  quadPath(c, [[x, y - ch / 2 - 16], [x + 7, y - ch / 2 - 5], [x, y - ch / 2 + 2], [x - 7, y - ch / 2 - 5]]); c.fillStyle = '#1a2227'; c.fill(); circ(c, x, y - ch / 2 - 7, 2.6, '#e9b75c');
  c.fillStyle = '#f6c877'; rrPath(c, x - 15, T + h - 2, 30, 16, 3); c.fill(); c.strokeStyle = '#141b20'; c.lineWidth = 2.5; c.stroke(); c.beginPath(); c.moveTo(x, T + h - 1); c.lineTo(x, T + h + 14); c.stroke();
}
function paintKoiPond(c, rng) {
  const { x, y, rx, ry } = POND;
  ell(c, x + 6, y + 9, rx + 4, ry + 4, 0, 'rgba(2,8,12,0.55)');
  for (let i = 0; i < 26; i += 1) {
    const a = (i / 26) * TAU + (rng() - 0.5) * 0.08, k = 1 + (rng() - 0.5) * 0.05, sz = 10 + rng() * 5;
    c.save(); c.translate(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); c.rotate(a);
    ell(c, 0, 0, sz, sz * 0.72, 0, rng() < 0.5 ? '#5a6370' : '#727c8a'); c.strokeStyle = 'rgba(16,22,28,0.6)'; c.lineWidth = 1.4; c.stroke();
    if (rng() < 0.35) circ(c, sz * 0.25, sz * 0.2, 2.4, 'rgba(62,112,76,0.65)'); c.restore();
  }
  const wt = c.createRadialGradient(x - 18, y - 14, 8, x, y, rx); wt.addColorStop(0, '#2a6e78'); wt.addColorStop(0.5, '#154954'); wt.addColorStop(1, '#092a34');
  c.fillStyle = wt; c.beginPath(); c.ellipse(x, y, rx - 5, ry - 5, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(4,14,20,0.7)'; c.lineWidth = 3; c.stroke();
  for (let i = 0; i < 10; i += 1) {
    const a = rng() * TAU, k = Math.sqrt(rng()) * 0.7; c.strokeStyle = `rgba(170,232,226,${0.12 + rng() * 0.18})`; c.lineWidth = 1 + rng();
    c.beginPath(); c.arc(x + Math.cos(a) * (rx - 18) * k, y + Math.sin(a) * (ry - 14) * k, 3 + rng() * 8, 0.2 + rng() * 2, 1.8 + rng() * 2.2); c.stroke();
  }
  const pads = [[-46, -18, 13], [-22, 20, 16], [10, -24, 12], [34, 12, 15], [56, -16, 10], [-58, 14, 9], [-8, -8, 9], [64, 22, 8]];
  for (let i = 0; i < pads.length; i += 1) {
    const [ox, oy, r] = pads[i], px = x + ox, py = y + oy;
    c.save(); c.translate(px, py); c.rotate(rng() * 6.28); ell(c, 0, 0, r, r * 0.82, 0, i % 2 ? '#2f6e45' : '#3c8250');
    c.fillStyle = '#16505b'; c.beginPath(); c.moveTo(0, 0); c.lineTo(r * 1.05, -r * 0.35); c.lineTo(r * 1.05, r * 0.18); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(160,210,150,0.35)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, r * 0.62, 0.4, 3.2); c.stroke(); c.restore();
    if (i === 1 || i === 4 || i === 6) {
      for (let p = 0; p < 6; p += 1) { const a = (p / 6) * TAU; circ(c, px + Math.cos(a) * 3.6, py + Math.sin(a) * 2.9, 2.2, p % 2 ? '#f4e7ef' : '#e9a6b8'); }
      circ(c, px, py, 1.9, '#f2c25b');
    }
  }
}
function paintFlowerBed(c, cx, cy, rx, ry, n, cols, rng) {
  c.save(); c.translate(cx, cy); c.rotate((rng() - 0.5) * 0.5);
  const base = c.createRadialGradient(0, 0, 4, 0, 0, rx); base.addColorStop(0, 'rgba(28,70,54,0.95)'); base.addColorStop(0.75, 'rgba(18,50,42,0.85)'); base.addColorStop(1, 'rgba(14,40,36,0)');
  c.fillStyle = base; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.fill();
  for (let i = 0; i < n * 1.25; i += 1) { const a = rng() * TAU, k = Math.sqrt(rng()), lr = 2.6 + rng() * 3.4; ell(c, Math.cos(a) * rx * k * 0.92, Math.sin(a) * ry * k * 0.92, lr, lr * 0.62, rng() * 3.14, rng() < 0.45 ? '#2f6a48' : rng() < 0.5 ? '#235640' : '#3d7c55'); }
  for (let i = 0; i < n; i += 1) {
    const a = rng() * TAU, k = Math.sqrt(rng()) * 0.9, fx = Math.cos(a) * rx * k, fy = Math.sin(a) * ry * k, sz = 2.1 + rng() * 2.2, col = cols[Math.floor(rng() * cols.length)];
    circ(c, fx, fy + 1, sz * 1.9, 'rgba(6,16,18,0.4)');
    for (let p = 0; p < 5; p += 1) { const pa = (p / 5) * TAU + i * 0.7; circ(c, fx + Math.cos(pa) * sz * 0.85, fy + Math.sin(pa) * sz * 0.85, sz * 0.72, col); }
    circ(c, fx, fy, sz * 0.58, '#f4d27a');
  }
  c.restore();
}
function paintRightGarden(c, rng) {
  const { x, y } = GARDEN;
  paintStoneWallBand(c, [[984, 452], [1010, 420], [1060, 400], [1120, 392], [1185, 398], [1235, 414], [1270, 436]], 24, rng);
  paintFlowerBed(c, x - 6, y + 10, 128, 108, 66, [PALETTE.coral, PALETTE.lilac, PALETTE.cream, '#e8a35a'], rng);
  ell(c, x + 6, y + 9, 46, 46, 0, 'rgba(2,8,12,0.55)');
  circ(c, x, y, 44, '#4a5260'); circ(c, x, y, 40, '#707887'); circ(c, x, y, 33, '#2f3742'); circ(c, x, y, 30, '#163f4a');
  const wt = c.createRadialGradient(x - 8, y - 8, 2, x, y, 30); wt.addColorStop(0, '#3d8a90'); wt.addColorStop(1, '#0f343f'); c.fillStyle = wt; c.beginPath(); c.arc(x, y, 30, 0, TAU); c.fill();
  circ(c, x, y, 12, '#5a6270'); circ(c, x, y, 9, '#7c8594'); circ(c, x - 3, y - 3, 4, '#aab4c2');
}
function paintFlowerBeds(c, rng) {
  const co = [PALETTE.coral, '#e58b7b', PALETTE.cream], li = [PALETTE.lilac, '#c2a9e2', PALETTE.cream], cr = [PALETTE.cream, '#f1d9a8', '#e8a35a'];
  paintFlowerBed(c, 300, 292, 58, 23, 22, co, rng); paintFlowerBed(c, 508, 302, 64, 22, 24, li, rng); paintFlowerBed(c, 704, 330, 40, 26, 16, cr, rng);
  paintFlowerBed(c, 300, 552, 56, 20, 18, co, rng); paintFlowerBed(c, 438, 558, 44, 18, 13, li, rng); paintFlowerBed(c, 522, 506, 28, 16, 8, cr, rng);
  paintFlowerBed(c, 250, 362, 22, 30, 11, li, rng); paintFlowerBed(c, 736, 512, 24, 20, 8, co, rng);
  paintFlowerBed(c, 104, 648, 78, 48, 28, [PALETTE.coral, PALETTE.lilac, PALETTE.cream], rng); paintFlowerBed(c, 66, 136, 46, 26, 14, [PALETTE.coral, PALETTE.cream], rng); paintFlowerBed(c, 930, 686, 52, 20, 11, [PALETTE.lilac, PALETTE.coral], rng);
}
function paintTrackRibbon(c, tr, rng) {
  const SH = TRACK.surfaceHalf;
  c.save(); c.fillStyle = 'rgba(2,7,11,0.5)'; ribbonPath(c, tr, SH + TRACK.curbWidth + 5); c.fill('evenodd');
  const g = c.createLinearGradient(0, 100, 0, 720); g.addColorStop(0, '#d2c09d'); g.addColorStop(0.5, '#c7b48f'); g.addColorStop(1, '#b7a27e');
  ribbonPath(c, tr, SH); c.fillStyle = g; c.fill();
  const g2 = c.createLinearGradient(60, 0, 960, 0); g2.addColorStop(0, 'rgba(60,48,34,0.16)'); g2.addColorStop(0.5, 'rgba(255,244,220,0.08)'); g2.addColorStop(1, 'rgba(40,34,28,0.18)'); c.fillStyle = g2; c.fill();
  c.save(); ribbonPath(c, tr, SH); c.clip();
  for (let i = 0; i < 3600; i += 1) {
    const p = tr.samples[Math.floor(rng() * tr.count)], lat = (rng() * 2 - 1) * (SH - 1), al = (rng() - 0.5) * tr.stepLen, r = 0.5 + rng() * 1.2;
    c.fillStyle = rng() < 0.55 ? `rgba(92,74,52,${0.1 + rng() * 0.22})` : `rgba(250,240,218,${0.1 + rng() * 0.2})`; c.fillRect(p.x + p.nx * lat + p.tx * al - r, p.y + p.ny * lat + p.ty * al - r, r * 2, r * 2);
  }
  c.lineWidth = 5; c.strokeStyle = 'rgba(84,68,50,0.1)';
  for (let i = 0; i < 18; i += 1) { const p = tr.samples[Math.floor(rng() * tr.count)], lat = (rng() * 2 - 1) * 30; c.save(); c.translate(p.x + p.nx * lat, p.y + p.ny * lat); c.rotate(p.angle); ell(c, 0, 0, 26 + rng() * 30, 2 + rng() * 3.5, 0, `rgba(186,226,224,${0.05 + rng() * 0.08})`); c.restore(); }
  const gl = c.createRadialGradient(380, 225, 10, 380, 225, 190); gl.addColorStop(0, 'rgba(255,190,110,0.16)'); gl.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = gl; c.fillRect(150, 60, 460, 330);
  c.restore(); ribbonPath(c, tr, SH); c.strokeStyle = 'rgba(70,54,38,0.75)'; c.lineWidth = 2; c.stroke(); c.restore();
}
function paintCurbs(c, tr) {
  const inner = TRACK.surfaceHalf, outer = inner + TRACK.curbWidth, step = 3;
  for (let side = -1; side <= 1; side += 2) for (let i = 0; i < tr.count; i += step) {
    const a = tr.samples[i], b = tr.samples[(i + step) % tr.count], a0 = inner * side, a1 = outer * side;
    quadPath(c, [[a.x + a.nx * a0, a.y + a.ny * a0], [b.x + b.nx * a0, b.y + b.ny * a0], [b.x + b.nx * a1, b.y + b.ny * a1], [a.x + a.nx * a1, a.y + a.ny * a1]]);
    c.fillStyle = (i / step) % 2 === 0 ? PALETTE.curbRed : PALETTE.curbCream; c.fill();
  }
  c.lineWidth = 1.4; c.strokeStyle = 'rgba(62,36,26,0.55)';
  for (const lat of [inner, outer]) for (let side = -1; side <= 1; side += 2) {
    c.beginPath(); for (let i = 0; i < tr.count; i += 2) { const p = tr.samples[i]; if (i) c.lineTo(p.x + p.nx * lat * side, p.y + p.ny * lat * side); else c.moveTo(p.x + p.nx * lat * side, p.y + p.ny * lat * side); } c.closePath(); c.stroke();
  }
}
function paintStartAndGrid(c, tr) {
  const p = tr.samples[0], W = (a, b) => [p.x + p.tx * a + p.nx * b, p.y + p.ty * a + p.ny * b], cols = 10, cell = (TRACK.surfaceHalf * 2) / cols, rows = 3;
  for (let r = 0; r < rows; r += 1) for (let i = 0; i < cols; i += 1) {
    const a0 = (r - rows / 2) * cell, ac = -TRACK.surfaceHalf + i * cell;
    quadPath(c, [W(a0, ac), W(a0, ac + cell), W(a0 + cell, ac + cell), W(a0 + cell, ac)]); c.fillStyle = (r + i) % 2 === 0 ? '#f7efdc' : '#1d1713'; c.fill();
  }
  c.strokeStyle = '#c8432c'; c.lineWidth = 4;
  for (const off of [(-rows / 2) * cell - 2.5, (rows / 2) * cell + 2.5]) { const a = W(off, -TRACK.surfaceHalf), b = W(off, TRACK.surfaceHalf); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  for (const side of [-1, 1]) {
    const [fx, fy] = W(0, side * (TRACK.surfaceHalf + 6)), [px, py] = W(2, side * (TRACK.surfaceHalf + 22));
    circ(c, fx + 2, fy + 3, 7, 'rgba(0,0,0,0.4)'); circ(c, fx, fy, 6, '#3d4652'); circ(c, fx, fy, 4, '#b8893e'); circ(c, fx - 1, fy - 1, 1.6, '#ffe6a8');
    quadPath(c, [[fx, fy], [px + 6, py - 6], [px - 6, py + 6]]); c.fillStyle = side > 0 ? '#c8432c' : '#f3e7cd'; c.fill();
  }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 15px Georgia, "DejaVu Serif", serif';
  for (let i = 0; i < tr.gridSlots.length; i += 1) {
    const s = tr.gridSlots[i]; c.save(); c.translate(s.x, s.y); c.rotate(s.heading);
    c.strokeStyle = 'rgba(248,238,216,0.5)'; c.lineWidth = 2; rrPath(c, -25, -17, 50, 34, 6); c.stroke();
    c.fillStyle = 'rgba(96,74,48,0.42)'; rrPath(c, -22, -14, 44, 28, 4); c.fill(); c.fillStyle = 'rgba(248,238,216,0.72)'; c.fillText(String(i + 1), -16, 0); c.restore();
  }
}
function paintHedges(c, tr, rng) {
  const sc = tr.shortcut, base = TRACK.surfaceHalf + TRACK.curbWidth + 7, gap = (s) => (s > sc.sEntry - 0.036 && s < sc.sEntry + 0.03) || (s > sc.sExit - 0.031 && s < sc.sExit + 0.035);
  for (const side of [-1, 1]) for (let i = 0; i < tr.count; i += 2) {
    const p = tr.samples[i]; if (side > 0 && gap(p.s)) continue;
    const x = p.x + p.nx * base * side, y = p.y + p.ny * base * side;
    circ(c, x + 4, y + 5, 10 + rng() * 2.5, 'rgba(2,8,12,0.5)'); circ(c, x, y, 10.5 + rng() * 2.2, rng() < 0.5 ? '#0f2c27' : '#12332c');
    circ(c, x - 2, y - 2, 6.5 + rng() * 2.2, rng() < 0.5 ? '#1b4636' : '#205040');
    if (rng() < 0.7) circ(c, x - 2.5 + (rng() - 0.5) * 4, y - 2.5 + (rng() - 0.5) * 4, 2.8 + rng() * 2.2, rng() < 0.5 ? '#2f6c4c' : '#3a7d57');
  }
}
function paintSoilBed(c, tr, rng) {
  const sc = tr.shortcut, len = sc.len, H = SOIL.half, W = (a, b) => [sc.ax + sc.dx * a + sc.nx * b, sc.ay + sc.dy * a + sc.ny * b];
  const quad = (a0, a1, c0, c1) => quadPath(c, [W(a0, c0), W(a1, c0), W(a1, c1), W(a0, c1)]);
  quadPath(c, [W(-4, -(H + 3)), W(len + 4, -(H + 3)), W(len + 4, H + 3), W(-4, H + 3)].map(([x, y]) => [x + 5, y + 6])); c.fillStyle = 'rgba(2,8,12,0.45)'; c.fill();
  quad(-6, len + 8, -H, H); c.fillStyle = '#443021'; c.fill(); c.save(); c.clip();
  for (let i = 0; i < 170; i += 1) { const [x, y] = W(rng() * (len + 14) - 6, (rng() * 2 - 1) * H); circ(c, x, y, 1.5 + rng() * 4, rng() < 0.5 ? 'rgba(36,24,16,0.55)' : 'rgba(112,82,58,0.5)'); }
  quad(-4, len + 6, -SOIL.furrowHalf, SOIL.furrowHalf); c.fillStyle = '#6f523a'; c.fill();
  for (let k = -3; k <= 3; k += 1) {
    const a = W(0, (k / 3.4) * SOIL.furrowHalf), b = W(len, (k / 3.4) * SOIL.furrowHalf);
    c.strokeStyle = k % 2 === 0 ? 'rgba(52,34,22,0.55)' : 'rgba(160,122,88,0.45)'; c.lineWidth = k % 2 === 0 ? 1.4 : 1.1; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
  }
  c.strokeStyle = 'rgba(40,26,16,0.28)'; c.lineWidth = 1.2;
  for (let al = 4; al < len; al += 7) { const a = W(al, -SOIL.furrowHalf + 1), b = W(al + 1.5, SOIL.furrowHalf - 1); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  for (let i = 0; i < 44; i += 1) {
    const side = rng() < 0.5 ? -1 : 1, [x, y] = W(rng() * (len + 8) - 4, side * (SOIL.furrowHalf + 2 + rng() * (H - SOIL.furrowHalf - 4))), r = 2 + rng() * 3.6;
    circ(c, x + 1, y + 1.5, r, 'rgba(18,12,8,0.5)'); circ(c, x, y, r, rng() < 0.5 ? '#5c4230' : '#7a5b42'); circ(c, x - r * 0.3, y - r * 0.3, r * 0.35, 'rgba(196,160,124,0.35)');
  }
  c.restore();
  for (const side of [-1, 1]) {
    const a = W(-4, side * H), b = W(len + 6, side * H); c.strokeStyle = 'rgba(22,14,9,0.8)'; c.lineWidth = 4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
    c.strokeStyle = 'rgba(120,88,60,0.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(a[0] - sc.nx * side * 3, a[1] - sc.ny * side * 3); c.lineTo(b[0] - sc.nx * side * 3, b[1] - sc.ny * side * 3); c.stroke();
  }
  const [sx, sy] = W(18, -(H + 16)); c.save(); c.translate(sx, sy); c.rotate(0.1);
  c.fillStyle = 'rgba(0,0,0,0.42)'; c.fillRect(-46, -21, 100, 36); c.fillStyle = '#6b4a2c'; c.fillRect(-2, 5, 5, 27);
  c.fillStyle = '#d9b87e'; rrPath(c, -50, -25, 100, 30, 5); c.fill(); c.strokeStyle = '#4d341c'; c.lineWidth = 2; c.stroke();
  c.strokeStyle = 'rgba(77,52,28,0.45)'; c.lineWidth = 1; rrPath(c, -46, -21, 92, 22, 3); c.stroke();
  c.fillStyle = '#7a5a3f'; rrPath(c, -42, -17, 12, 14, 3); c.fill();
  c.strokeStyle = '#3c2818'; c.lineWidth = 1.4;
  for (let i = -1; i <= 1; i += 1) { c.beginPath(); c.moveTo(-39, -10 + i * 3); c.lineTo(-33, -10 + i * 3); c.stroke(); }
  c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillStyle = '#3a2614'; c.font = 'bold 13px "Trebuchet MS", "DejaVu Sans", sans-serif'; c.fillText('SOIL BED', -25, -10.5); c.restore();
}
function paintLantern(c, x, y, sc = 1) {
  const gl = c.createRadialGradient(x, y, 2, x, y, 58 * sc); gl.addColorStop(0, 'rgba(255,190,104,0.5)'); gl.addColorStop(0.4, 'rgba(255,172,88,0.22)'); gl.addColorStop(1, 'rgba(255,160,80,0)');
  c.fillStyle = gl; c.beginPath(); c.arc(x, y, 58 * sc, 0, TAU); c.fill();
  c.save(); c.translate(x, y); c.scale(sc, sc);
  circ(c, 2, 3, 9, 'rgba(0,0,0,0.45)'); circ(c, 0, 0, 8, '#3f4651'); circ(c, 0, 0, 6, '#5c6572');
  quadPath(c, [[0, -7], [6, 0], [0, 7], [-6, 0]]); c.fillStyle = '#ffd58a'; c.fill(); circ(c, 0, 0, 3.6, '#fff4d2'); circ(c, 0, 0, 1.8, '#fff');
  c.strokeStyle = '#2a2118'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -7); c.lineTo(6, 0); c.lineTo(0, 7); c.lineTo(-6, 0); c.closePath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.stroke(); c.restore();
}
function createScenery(tr) {
  const canvas = document.createElement('canvas'); canvas.width = FIELD.width; canvas.height = FIELD.height;
  const c = canvas.getContext('2d'), rng = createRandom(20261223);
  paintLawns(c, rng); paintTrackRibbon(c, tr, rng); paintCurbs(c, tr); paintStartAndGrid(c, tr); paintHedges(c, tr, rng);
  paintFlowerBeds(c, rng); paintKoiPond(c, rng); paintGlasshouse(c, rng); paintRightGarden(c, rng); paintSoilBed(c, tr, rng);
  for (const [x, y, s] of LANTERNS) paintLantern(c, x, y, s);
  return { canvas, ctx: c };
}
function paintRaceRecap(dstCtx, frames) {
  const c = dstCtx, W = FIELD.width, H = FIELD.height;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.lineJoin = 'round';
  c.fillStyle = PALETTE.night; c.fillRect(0, 0, W, H);
  const glow = c.createRadialGradient(640, 320, 80, 640, 320, 760);
  glow.addColorStop(0, 'rgba(28,74,64,0.36)'); glow.addColorStop(0.55, 'rgba(8,24,32,0.2)'); glow.addColorStop(1, 'rgba(2,6,10,0.72)');
  c.fillStyle = glow; c.fillRect(0, 0, W, H);
  const vg = c.createRadialGradient(640, 360, 320, 640, 360, 790);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  c.fillStyle = vg; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 34; i += 1) circ(c, (i * 197.3 + 43) % W, (i * 83.7 + 27) % 92, 1 + (i % 3) * 0.4, `rgba(246,236,214,${0.18 + ((i * 7) % 5) * 0.05})`);
  c.strokeStyle = 'rgba(230,194,124,0.9)'; c.lineWidth = 3; c.strokeRect(12, 12, W - 24, H - 24);
  c.strokeStyle = 'rgba(184,137,62,0.45)'; c.lineWidth = 1; c.strokeRect(17, 17, W - 34, H - 34);
  if (typeof drawEmblem === 'function') drawEmblem(c, 54, 48, 42);
  else { c.save(); c.translate(54, 48); c.rotate(Math.PI / 4); c.fillStyle = '#c9a256'; c.fillRect(-14, -14, 28, 28); c.strokeStyle = '#4b3417'; c.lineWidth = 3; c.strokeRect(-14, -14, 28, 28); c.restore(); }
  c.textAlign = 'left'; c.textBaseline = 'middle';
  c.font = `bold 46px ${FONTS.display}`; c.strokeStyle = 'rgba(8,16,24,0.9)'; c.lineWidth = 7; c.strokeText('PETAL & PISTON', 92, 37);
  c.fillStyle = '#f8eed8'; c.fillText('PETAL & PISTON', 92, 37);
  c.font = `bold 20px ${FONTS.sans}`; c.fillStyle = '#e9c27c'; c.fillText('A MIDNIGHT GARDEN GRAND PRIX  ·  RACE RECAP', 94, 73);
  const tx = 702, ty = 15, tw = 546, th = 64;
  c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 10; c.shadowOffsetY = 4;
  const tg = c.createLinearGradient(0, ty, 0, ty + th); tg.addColorStop(0, '#f8efd8'); tg.addColorStop(1, '#e7d5b1');
  c.fillStyle = tg; rrPath(c, tx, ty, tw, th, 9); c.fill(); c.restore();
  c.strokeStyle = PALETTE.brass; c.lineWidth = 2.2; rrPath(c, tx + 1, ty + 1, tw - 2, th - 2, 8); c.stroke();
  c.fillStyle = PALETTE.vermilion; rrPath(c, tx + 10, ty + 10, 5, th - 20, 2); c.fill();
  c.fillStyle = PALETTE.ink; c.font = `bold 21px ${FONTS.sans}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('3 LAPS  ·  6 KARTS  ·  FINISH 1ST OF 6', tx + tw / 2 + 2, ty + th / 2 + 1);
  c.strokeStyle = 'rgba(230,194,124,0.65)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(22, 90); c.lineTo(W - 22, 90); c.stroke();
  c.save(); c.translate(640, 90); c.rotate(Math.PI / 4); c.fillStyle = '#e9c27c'; c.fillRect(-4, -4, 8, 8); c.restore();
  const marginX = 20, gapX = 18, cellW = 611, cellH = 286, gapY = 8, top = 102;
  const iw = cellW - 4, ih = 228, ratio = iw / ih;
  const crops = [
    { sx: 0, sy: 0, sw: 860, sh: 860 / ratio },
    { sx: 0, sy: 219, sw: 1280, sh: 1280 / ratio },
    { sx: 4, sy: 0, sw: 1276, sh: 1276 / ratio },
    { sx: 0, sy: 0, sw: 1280, sh: 1280 / ratio },
  ];
  for (let i = 0; i < 4; i += 1) {
    const fr = frames && frames[i] ? frames[i] : null;
    const x = marginX + (i % 2) * (cellW + gapX), y = top + Math.floor(i / 2) * (cellH + gapY);
    c.fillStyle = '#efdfbd'; rrPath(c, x, y, cellW, cellH, 8); c.fill();
    const ix = x + 2, iy = y + 2;
    c.save(); rrPath(c, ix, iy, iw, ih, 5); c.clip();
    const cr = crops[i];
    if (fr && fr.canvas) c.drawImage(fr.canvas, cr.sx, cr.sy, cr.sw, cr.sh, ix, iy, iw, ih);
    else { c.fillStyle = '#122830'; c.fillRect(ix, iy, iw, ih); }
    c.restore();
    const capY = iy + ih;
    const pg = c.createLinearGradient(0, capY, 0, capY + 54); pg.addColorStop(0, '#f8efd8'); pg.addColorStop(1, '#ead9b6');
    c.fillStyle = pg; c.fillRect(ix, capY, iw, 54);
    c.strokeStyle = 'rgba(184,137,62,0.7)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(ix, capY + 0.5); c.lineTo(ix + iw, capY + 0.5); c.stroke();
    c.textAlign = 'left'; c.textBaseline = 'top';
    c.fillStyle = PALETTE.ink; c.font = `bold 24px ${FONTS.display}`; c.fillText(fr ? fr.title : '', ix + 14, capY + 5);
    c.fillStyle = PALETTE.inkSoft; c.font = `bold 22px ${FONTS.sans}`; c.fillText(fr ? fr.caption : '', ix + 14, capY + 30);
    c.strokeStyle = PALETTE.cream; c.lineWidth = 2; rrPath(c, x + 1, y + 1, cellW - 2, cellH - 2, 7); c.stroke();
    const bx = x + 27, by = y + 27;
    c.save(); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 8; c.shadowOffsetY = 3; circ(c, bx, by, 19, '#d9b25e'); c.restore();
    c.strokeStyle = '#4b3417'; c.lineWidth = 2.5; c.beginPath(); c.arc(bx, by, 19, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,246,214,0.7)'; c.lineWidth = 1.2; c.beginPath(); c.arc(bx, by, 15.5, 0, TAU); c.stroke();
    c.fillStyle = '#2a2018'; c.font = `bold 24px ${FONTS.display}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), bx, by + 1);
  }
  c.textBaseline = 'middle'; c.font = `bold 20px ${FONTS.sans}`;
  c.textAlign = 'left'; c.fillStyle = '#f3e7cd'; c.fillText('FIREFLY boost  ·  HORNET homing dart  ·  DEWDROP shield  ·  SOIL BED shortcut', 24, 696);
  c.textAlign = 'right'; c.fillStyle = '#e9c27c'; c.fillText('W A S D / SPACE / E', W - 24, 696);
  c.restore();
}
