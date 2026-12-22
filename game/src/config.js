// config.js — palette, physics/item tuning, driver roster, grid rows and HUD layout.
const FIELD = { width: 1280, height: 720 };
const STEP = 1 / 60; // fixed 60 Hz simulation step
const TOTAL_LAPS = 3;
const TRACK = {
  samples: 512, surfaceHalf: 44, offTrackAt: 40, barrierLat: 48, curbWidth: 8, startLineX: 395,
};
const KART = {
  radius: 16,         // collision circle; karts are ~52x34 px sprites
  maxSpeed: 195,      // px/s: a clean lap is ~11-13 s, a 3-lap grand prix ~40 s
  accel: 245,         // px/s^2: 0 to top speed in ~0.8 s, snappy but readable
  brakeDecel: 430,    // strong brake so corners can be defended
  reverseMax: 72,
  coastDrag: 65,
  turnRate: 2.45,     // rad/s at grip: the 77 px hairpin needs braking unless you drift
  driftTurnRate: 2.95,// rad/s drifting: the extra rotation is the reward for committing
  lowSpeedSteer: 0.45,
  driftMinSpeed: 95,  // cannot start a drift below this (no pivoting on the grid)
  driftSlipMax: 0.44, // radians the travel direction lags behind the nose
  driftSlipRate: 7.5,
  gripReturn: 9.0,
  spinTime: 1.15,     // one hornet spin-out: a real setback, not a death
  hitInvuln: 1.5,     // post-spin grace so hornets cannot chain-stun
  offTrackFactor: 0.5,// grass halves top speed
};
const DRIFT = {
  tiers: [0.62, 1.45, 2.35],
  boosts: [{ time: 0.5, mult: 1.22 }, { time: 0.85, mult: 1.32 }, { time: 1.25, mult: 1.45 }],
  tierColors: ['#6fd7ff', '#ffb347', '#ff6a4d'],
};
const FIREFLY = { boostTime: 1.8, boostMult: 1.42 };
const HORNET = { speed: 560, turnRate: 5.2, life: 5.5, radius: 11 };
const DEWDROP = { shieldTime: 6.0, radius: 24 };
const POD = { radius: 17, lateral: [-23, 0, 23], respawn: 5.0, rouletteTime: 0.95, rouletteTick: 0.085 };
const SOIL = { half: 43, clamp: 31, furrowHalf: 11, looseFrom: 18, furrowFactor: 1.06, edgeFactor: 0.8, looseFactor: 0.55 };
const ITEM_IDS = ['firefly', 'hornet', 'dewdrop'];
const ITEM_LABELS = { firefly: 'FIREFLY', hornet: 'HORNET', dewdrop: 'DEWDROP' };
const ITEM_BLURBS = { firefly: 'instant boost', hornet: 'homing dart', dewdrop: 'dew shield' };
const ITEM_WEIGHTS = {
  1: { firefly: 0.2, hornet: 0.3, dewdrop: 0.5 },
  2: { firefly: 0.3, hornet: 0.35, dewdrop: 0.35 },
  3: { firefly: 0.35, hornet: 0.35, dewdrop: 0.3 },
  4: { firefly: 0.45, hornet: 0.32, dewdrop: 0.23 },
  5: { firefly: 0.52, hornet: 0.3, dewdrop: 0.18 },
  6: { firefly: 0.6, hornet: 0.26, dewdrop: 0.14 },
};
const DRIVERS = [
  { id: 'player', name: 'You', tag: 'YOU', number: 7, isPlayer: true, style: 'All-rounder',
    body: '#f4ead2', nose: '#d24a33', trim: '#2a2320', helmet: '#f7f0e0', helmetBand: '#d24a33',
    numberBg: '#f6ecd6', numberInk: '#2a2018', ui: '#f0e2c4',
    stats: { speed: 1.0, accel: 1.0, turn: 1.0, drift: 1.0, shortcut: 0.5, itemUse: 1.0 } },
  { id: 'marigold', name: 'Marigold', tag: 'MAR', number: 3, style: 'Aggressive overtaker',
    body: '#e6a032', nose: '#fff1cf', trim: '#3a2a16', helmet: '#f4efe0', helmetBand: '#c97a1c',
    numberBg: '#fff1cf', numberInk: '#3a2a16', ui: '#f0b040',
    stats: { speed: 1.0, accel: 1.04, turn: 1.0, drift: 0.85, shortcut: 0.3, itemUse: 0.8 } },
  { id: 'foxglove', name: 'Foxglove', tag: 'FOX', number: 11, style: 'Sweep specialist',
    body: '#d65b7c', nose: '#ffe6df', trim: '#3a1c26', helmet: '#ffe6df', helmetBand: '#b03a5c',
    numberBg: '#ffe6df', numberInk: '#3a1c26', ui: '#e06a8c',
    stats: { speed: 0.995, accel: 0.97, turn: 0.95, drift: 0.7, shortcut: 0.2, itemUse: 0.75 } },
  { id: 'thistle', name: 'Thistle', tag: 'THI', number: 5, style: 'Drift technician',
    body: '#9a84cf', nose: '#f2ebff', trim: '#2c2340', helmet: '#f2ebff', helmetBand: '#6f5aa8',
    numberBg: '#f2ebff', numberInk: '#2c2340', ui: '#a98bcf',
    stats: { speed: 0.995, accel: 1.05, turn: 1.07, drift: 1.0, shortcut: 0.45, itemUse: 0.75 } },
  { id: 'cinder', name: 'Cinder', tag: 'CIN', number: 18, style: 'Late-braking item hunter',
    body: '#4f5d6b', nose: '#f0c36a', trim: '#1d242b', helmet: '#f0c36a', helmetBand: '#2b3540',
    numberBg: '#f0c36a', numberInk: '#1d242b', ui: '#d9a441',
    stats: { speed: 1.0, accel: 1.0, turn: 0.99, drift: 0.8, shortcut: 0.25, itemUse: 1.0 } },
  { id: 'bramble', name: 'Bramble', tag: 'BRA', number: 24, style: 'Shortcut gambler',
    body: '#4f9a55', nose: '#e8f2c8', trim: '#1d3320', helmet: '#e8f2c8', helmetBand: '#357a3d',
    numberBg: '#e8f2c8', numberInk: '#1d3320', ui: '#63b069',
    stats: { speed: 1.0, accel: 1.03, turn: 1.02, drift: 0.85, shortcut: 0.9, itemUse: 0.8 } },
];
const GRID_ORDER = ['marigold', 'foxglove', 'thistle', 'cinder', 'bramble', 'player'];
const GRID_ROWS = [{ back: 36, lat: [-20, 20] }, { back: 80, lat: [-20, 20] }, { back: 124, lat: [-20, 20] }];
const PALETTE = {
  night: '#07121c', lawnOuter: '#0f292b', stone: '#5c6470', track: '#cbb994',
  curbRed: '#c0462f', curbCream: '#f1e4c8', soil: '#4a3527', furrow: '#7a5a3f', water: '#0f343d',
  amber: '#ffb45a', paper: '#f3e7cd', ink: '#2a2018', inkSoft: '#5f4c39',
  vermilion: '#c8432c', vermilionDeep: '#9c3320', brass: '#b8893e', brassLight: '#e6c27c',
  cream: '#f6ecd6', coral: '#d9776a', lilac: '#a98bcf', leafLight: '#9bc07a', firefly: '#ffe27a', dew: '#7fe3e0',
};
const FONTS = {
  display: 'Georgia, "DejaVu Serif", "Noto Serif", "Times New Roman", serif',
  sans: '"Trebuchet MS", "DejaVu Sans", "Noto Sans", Arial, sans-serif',
};
const HUD = {
  topLeft: { x: 16, y: 12, w: 286, h: 80 },
  itemSlot: { x: 1000, y: 12, w: 264, h: 80 },
  standings: { x: 992, y: 104, w: 272, h: 252 },
  timerCenter: { x: 640, y: 18 },
};
