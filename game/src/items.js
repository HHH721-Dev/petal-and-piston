// items.js — item pods and roulette, Firefly boost, Hornet homing dart, Dewdrop shield.
function rollItem(rank, rng) {
  const table = ITEM_WEIGHTS[clamp(Math.round(rank), 1, 6)];
  const r = rng();
  let acc = 0;
  for (const id of ITEM_IDS) { acc += table[id]; if (r <= acc) return id; }
  return ITEM_IDS[ITEM_IDS.length - 1];
}
function startRoulette(kart, rng, events) {
  kart.item.held = 'roulette';
  kart.item.roulette = POD.rouletteTime;
  kart.item.result = rollItem(kart.rank, rng);
  kart.item.tick = 0;
  kart.item.shownIndex = Math.floor(rng() * ITEM_IDS.length) % ITEM_IDS.length;
  events?.push({ type: 'pickup', kart });
}
function useItem(kart, race, rng, events) {
  if (kart.spin > 0) return false;
  const held = kart.item.held;
  if (held !== 'firefly' && held !== 'hornet' && held !== 'dewdrop') return false;
  kart.item.held = null; kart.item.roulette = 0; kart.item.result = null;
  kart.stats.itemsUsed += 1;
  if (held === 'firefly') {
    addBoost(kart, FIREFLY.boostTime, FIREFLY.boostMult, 'firefly', 0);
    events?.push({ type: 'item-use', kart, item: 'firefly' });
    events?.push({ type: 'firefly', kart });
  } else if (held === 'dewdrop') {
    kart.shield = DEWDROP.shieldTime;
    events?.push({ type: 'item-use', kart, item: 'dewdrop' });
    events?.push({ type: 'shield-up', kart });
  } else {
    launchHornet(kart, race, events);
    events?.push({ type: 'item-use', kart, item: 'hornet' });
  }
  return true;
}
function launchHornet(kart, race, events) {
  const order = race.order;
  let pos = order.indexOf(kart);
  if (pos < 0) pos = 0;
  let target = order[(pos - 1 + order.length) % order.length];
  if (!target || target === kart) target = order.find((other) => other !== kart) || null;
  const heading = kart.heading;
  const hornet = {
    x: kart.x + Math.cos(heading) * 20, y: kart.y + Math.sin(heading) * 20,
    angle: target ? Math.atan2(target.y - kart.y, target.x - kart.x) : heading,
    owner: kart, target, age: 0, life: HORNET.life, spin: 0,
  };
  race.hornets.push(hornet);
  events?.push({ type: 'hornet-launch', kart, hornet });
  return hornet;
}
function updateItems(race, dt, rng, events) {
  for (const pod of race.pods) {
    if (!pod.active) {
      pod.timer -= dt;
      if (pod.timer <= 0) { pod.active = true; pod.timer = 0; events?.push({ type: 'pod-respawn', pod }); }
    }
  }
  for (const kart of race.karts) {
    if (kart.item.held !== null || kart.spin > 0 || kart.finished) continue;
    for (const pod of race.pods) {
      if (!pod.active) continue;
      const dx = kart.x - pod.x, dy = kart.y - pod.y;
      const reach = POD.radius + KART.radius;
      if (dx * dx + dy * dy < reach * reach) {
        pod.active = false; pod.timer = POD.respawn;
        startRoulette(kart, rng, events);
        break;
      }
    }
  }
  for (const kart of race.karts) {
    if (kart.item.held !== 'roulette') continue;
    kart.item.roulette -= dt;
    kart.item.tick -= dt;
    if (kart.item.tick <= 0) {
      kart.item.tick = POD.rouletteTick;
      kart.item.shownIndex = (kart.item.shownIndex + 1 + Math.floor(rng() * ITEM_IDS.length)) % ITEM_IDS.length;
      events?.push({ type: 'roulette-tick', kart });
    }
    if (kart.item.roulette <= 0) {
      kart.item.held = kart.item.result; kart.item.result = null; kart.item.roulette = 0;
      events?.push({ type: 'item-ready', kart, item: kart.item.held });
    }
  }
  updateHornets(race, dt, events);
}
function updateHornets(race, dt, events) {
  const list = race.hornets;
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const h = list[i];
    h.age += dt; h.life -= dt;
    let target = h.target;
    if (!target || target.finished) {
      let best = Infinity; target = null;
      for (const k of race.karts) {
        if (k === h.owner) continue;
        const d = (k.x - h.x) * (k.x - h.x) + (k.y - h.y) * (k.y - h.y);
        if (d < best) { best = d; target = k; }
      }
      h.target = target;
    }
    if (!target || h.life <= 0) { events?.push({ type: 'hornet-expire', hornet: h }); list.splice(i, 1); continue; }
    const desired = Math.atan2(target.y - h.y, target.x - h.x);
    const diff = wrapAngle(desired - h.angle);
    const maxTurn = HORNET.turnRate * dt;
    h.angle = wrapAngle(h.angle + clamp(diff, -maxTurn, maxTurn));
    const speed = HORNET.speed * (h.age < 0.22 ? 0.45 + (0.55 * h.age) / 0.22 : 1.12);
    h.x += Math.cos(h.angle) * speed * dt;
    h.y += Math.sin(h.angle) * speed * dt;
    let hit = null;
    const hitR = HORNET.radius + KART.radius;
    for (const k of race.karts) {
      if (k === h.owner) continue;
      const dx = k.x - h.x, dy = k.y - h.y;
      if (dx * dx + dy * dy < hitR * hitR) { hit = k; break; }
    }
    if (hit === null) continue;
    list.splice(i, 1);
    if (hit.shield > 0) {
      hit.shield = 0; hit.stats.shieldsBlocked += 1;
      events?.push({ type: 'shield-block', kart: hit, hornet: h, x: h.x, y: h.y });
    } else if (hit.spin > 0 || hit.invuln > 0) {
      events?.push({ type: 'hornet-fizzle', kart: hit, x: h.x, y: h.y });
    } else {
      spinOutKart(hit, events, 'hornet');
      h.owner.stats.hornetsHit += 1;
      events?.push({ type: 'hornet-hit', kart: hit, owner: h.owner, x: hit.x, y: hit.y });
    }
  }
}
