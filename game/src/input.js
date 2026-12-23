// input.js — keyboard and touch controls: held steering/throttle/drift plus latched actions.
const ACTION_CONFIRM = 1;
const ACTION_PAUSE = 2;
const ACTION_RESET = 4;
const ACTION_MUTE = 8;
const ACTION_CAM = 16;
const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);
const THROTTLE_KEYS = new Set(['ArrowUp', 'KeyW']);
const BRAKE_KEYS = new Set(['ArrowDown', 'KeyS']);
const DRIFT_KEYS = new Set(['Space']);
const ITEM_KEYS = new Set(['KeyE', 'KeyF']);
const CONFIRM_KEYS = new Set(['Enter', 'NumpadEnter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const RESET_KEYS = new Set(['KeyR']);
const MUTE_KEYS = new Set(['KeyM']);
const CAM_KEYS = new Set(['KeyC']);
function detectTouch() {
  try { return typeof window !== 'undefined' && ('ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0); }
  catch { return false; }
}
function createInput(canvas, touchRoot) {
  const held = { left: false, right: false, throttle: false, brake: false, drift: false, tLeft: false, tRight: false, tThrottle: false, tBrake: false, tDrift: false };
  let actions = 0;
  let itemQueued = false;
  const touchHeld = new Map();
  function onKeyDown(event) {
    const code = event.code;
    if (LEFT_KEYS.has(code)) held.left = true;
    else if (RIGHT_KEYS.has(code)) held.right = true;
    else if (THROTTLE_KEYS.has(code)) held.throttle = true;
    else if (BRAKE_KEYS.has(code)) held.brake = true;
    else if (DRIFT_KEYS.has(code)) held.drift = true;
    else if (ITEM_KEYS.has(code)) { if (!event.repeat) itemQueued = true; }
    else if (CONFIRM_KEYS.has(code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE_KEYS.has(code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (RESET_KEYS.has(code)) { if (!event.repeat) actions |= ACTION_RESET; }
    else if (MUTE_KEYS.has(code)) { if (!event.repeat) actions |= ACTION_MUTE; }
    else if (CAM_KEYS.has(code)) { if (!event.repeat) actions |= ACTION_CAM; }
    else return;
    event.preventDefault();
  }
  function onKeyUp(event) {
    const code = event.code;
    if (LEFT_KEYS.has(code)) held.left = false;
    else if (RIGHT_KEYS.has(code)) held.right = false;
    else if (THROTTLE_KEYS.has(code)) held.throttle = false;
    else if (BRAKE_KEYS.has(code)) held.brake = false;
    else if (DRIFT_KEYS.has(code)) held.drift = false;
    else if (!(ITEM_KEYS.has(code) || CONFIRM_KEYS.has(code) || PAUSE_KEYS.has(code) || RESET_KEYS.has(code) || MUTE_KEYS.has(code) || CAM_KEYS.has(code))) return;
    event.preventDefault();
  }
  function clearAll() {
    held.left = held.right = held.throttle = held.brake = held.drift = false;
    held.tLeft = held.tRight = held.tThrottle = held.tBrake = held.tDrift = false;
    touchHeld.clear();
  }
  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp, { passive: false });
  window.addEventListener('blur', clearAll);
  canvas.addEventListener('pointerdown', (event) => { actions |= ACTION_CONFIRM; if (event.pointerType === 'mouse') event.preventDefault(); });
  if (touchRoot) {
    const syncTouch = () => {
      const active = new Set(touchHeld.values());
      held.tLeft = active.has('left'); held.tRight = active.has('right'); held.tThrottle = active.has('throttle');
      held.tBrake = active.has('brake'); held.tDrift = active.has('drift');
    };
    touchRoot.querySelectorAll('[data-touch]').forEach((btn) => {
      btn.addEventListener('pointerdown', (event) => {
        event.preventDefault(); event.stopPropagation();
        const action = btn.dataset.touch;
        btn.classList.add('on');
        if (action === 'item') { itemQueued = true; setTimeout(() => btn.classList.remove('on'), 140); return; }
        if (action === 'pause') { actions |= ACTION_PAUSE; setTimeout(() => btn.classList.remove('on'), 140); return; }
        touchHeld.set(event.pointerId, action); syncTouch();
        try { btn.setPointerCapture(event.pointerId); } catch { /* ignore */ }
      });
      const end = (event) => {
        if (btn.dataset.touch === 'item' || btn.dataset.touch === 'pause') return;
        if (touchHeld.get(event.pointerId) === btn.dataset.touch) touchHeld.delete(event.pointerId);
        syncTouch(); btn.classList.remove('on');
      };
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointercancel', end);
      btn.addEventListener('lostpointercapture', end);
    });
    touchRoot.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  return {
    controls() {
      const anyLeft = held.left || held.tLeft, anyRight = held.right || held.tRight;
      return {
        throttle: (held.throttle || held.tThrottle) ? 1 : 0,
        brake: (held.brake || held.tBrake) ? 1 : 0,
        steer: anyLeft && !anyRight ? -1 : anyRight && !anyLeft ? 1 : 0,
        drift: held.drift || held.tDrift,
        useItem: false,
      };
    },
    takeItem() { if (!itemQueued) return false; itemQueued = false; return true; },
    takeActions() { const taken = actions; actions = 0; return taken; },
    clear() { clearAll(); itemQueued = false; },
  };
}
