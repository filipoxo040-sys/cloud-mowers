// All economy numbers live here. No DOM or Three.js, so it is unit-testable.
import { BASE_PRICE, MULTIPLIERS, BASE } from './config.js';
export const ECONOMY = { basePrice: BASE_PRICE, capacity: BASE.capacity, pickupRadius: BASE.pickup };

export const MATERIALS = {
  normal:  { name: 'Normal Cloud',  rarity: 'Common',    color: '#eef6ff' },
  candy:   { name: 'Candy Cloud',   rarity: 'Uncommon',  color: '#ff9fd0' },
  storm:   { name: 'Storm Cloud',   rarity: 'Rare',      color: '#6c6fb8' },
  golden:  { name: 'Golden Cloud',  rarity: 'Epic',      color: '#ffc933' },
  rainbow: { name: 'Rainbow Cloud', rarity: 'Legendary', color: '#8ee36b' },
  frost:   { name: 'Frost Cloud',   rarity: 'Legendary', color: '#bff0ff' },
  cosmic:  { name: 'Cosmic Cloud',  rarity: 'Mythic',    color: '#4b2a8f' },
};
const table = () => Object.fromEntries(Object.keys(MATERIALS).map((k) => [k, 0]));

for (const [key, material] of Object.entries(MATERIALS)) material.multiplier = MULTIPLIERS[key];

/** `capacity` is stored on the state so that future bags can raise it. */
export const createEconomy = (capacity = ECONOMY.capacity) =>
  ({ coins: 0, capacity, bag: table(), collected: table(), earned: table() });

export const used = (e) => Object.values(e.bag).reduce((a, b) => a + b, 0);
export const unitPrice = (key) => Math.round(ECONOMY.basePrice * MATERIALS[key].multiplier);
export const stackValue = (e, key) => e.bag[key] * unitPrice(key);
export const bagValue = (e) => Object.keys(MATERIALS).reduce((sum, k) => sum + stackValue(e, k), 0);

/** Returns how many units fitted. The caller keeps the rest. */
export function collect(e, key, amount) {
  if (!MATERIALS[key] || !(amount > 0)) return 0;
  const taken = Math.min(Math.floor(amount), Math.max(0, e.capacity - used(e)));
  e.bag[key] += taken;
  e.collected[key] += taken;
  return taken;
}

/** Sells one stack and returns the Coins paid. Selling an empty stack pays 0. */
export function sell(e, key) {
  if (!MATERIALS[key]) return 0;
  const paid = stackValue(e, key);
  e.bag[key] = 0;
  e.coins += paid;
  e.earned[key] += paid;
  return paid;
}
export const sellAll = (e) => Object.keys(MATERIALS).reduce((sum, k) => sum + sell(e, k), 0);

/**
 * Loose clippings: {type, amount, x, y, z, vx, vy, vz, age}. They drift, are pulled towards a
 * nearby player with room, and are only removed once every unit is in the bag.
 */
export function addClipping(list, type, at, max = 1500, random = Math.random) {
  const close = list.find((c) => c.type === type && Math.hypot(c.x - at.x, c.y - at.y, c.z - at.z) < 0.7);
  const stack = close || (list.length >= max && list.find((c) => c.type === type));
  if (stack) { stack.amount++; stack.home ||= at.home; return; }
  list.push({ type, amount: 1, home: at.home, x: at.x, y: at.y, z: at.z, age: 0,
    vx: (random() - 0.5) * 3, vy: random() * 2, vz: (random() - 0.5) * 3 });
}

export function updateClippings(list, target, economy, dt) {
  const got = {};
  let blocked = false;
  for (let i = list.length - 1; i >= 0; i--) {
    const c = list[i];
    c.age += dt;
    const dx = target.x - c.x, dy = target.y - c.y, dz = target.z - c.z;
    const d = Math.hypot(dx, dy, dz);
    const pull = economy.pull || 1;
    // Clippings from a finished cloud fly to the player from further away.
    const near = c.age > 0.45 / pull && d < (c.home ? 18 : economy.pickupRadius || ECONOMY.pickupRadius);
    const room = used(economy) < economy.capacity;
    if (near && !room) blocked = true;
    if (near && room) {
      const step = Math.min(d, (7 + c.age * 3) * pull * dt) / (d || 1);
      c.x += dx * step; c.y += dy * step; c.z += dz * step;
      if (d < 0.8) {
        const taken = collect(economy, c.type, c.amount);
        got[c.type] = (got[c.type] || 0) + taken;
        c.amount -= taken;
        if (c.amount <= 0) list.splice(i, 1);
      }
    } else {
      const drag = Math.exp(-2.5 * dt);
      c.vx *= drag; c.vy *= drag; c.vz *= drag;
      c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
    }
  }
  return { got, blocked };
}

export const canMow = (e) => used(e) < e.capacity;
/** Where the blades cut this frame, or null. Checked before any cloud changes. */
export const mowTip = (e, held, tip) => (held && canMow(e) ? tip : null);
