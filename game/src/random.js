// random.js — seeded RNG and math/time helpers that make races, shots and tests deterministic.
function createRandom(seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a <= -Math.PI) a += Math.PI * 2;
  return a;
}
function approach(value, target, step) {
  return value < target ? Math.min(target, value + step) : value > target ? Math.max(target, value - step) : target;
}
function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '--:--.--';
  const total = Math.floor(seconds * 100) / 100;
  const mins = Math.floor(total / 60);
  const secs = Math.floor(total - mins * 60);
  const cs = Math.floor((total - mins * 60 - secs) * 100 + 1e-6);
  return `${mins}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}
function formatLap(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '--.--';
  const total = Math.floor(seconds * 100) / 100;
  const mins = Math.floor(total / 60);
  const secs = total - mins * 60;
  return mins > 0 ? `${mins}:${secs.toFixed(2).padStart(5, '0')}` : secs.toFixed(2);
}
