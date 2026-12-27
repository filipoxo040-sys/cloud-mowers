// Items and effects. Every price, gate and bonus number comes from config.js.
import { BASE, EFFECTS as E, UPGRADE_COSTS, COSMETIC_PRICES, } from './config.js';
const pct = (x) => `${Math.round(x * 100)}%`;
const speed = (x) => pct(x / BASE.power); // relative to the starter mower
const u = (cat, id, name, desc) => ({ cat, id, name, desc, ...UPGRADE_COSTS[id] });
export const UPGRADES = [
  u('mowers', 'basic', 'Basic Mower', 'Your free starter mower.'),
  u('mowers', 'turbo', 'Turbo Mower', `+${speed(E.turboPower)} of starter cutting speed per level.`),
  u('mowers', 'wide', 'Wide Mower', `+${E.wideRadius} m cutting radius.`),
  u('mowers', 'double', 'DoubleBlade', `Second blade, +${speed(E.doublePower)} of starter cutting speed.`),
  u('mowers', 'mega', 'Mega Mower', `+${E.megaRadius} m radius and longer reach.`),
  u('mowers', 'auto', 'Auto Mower', 'Press R to mow puffs within 6 m.'),
  u('mowers', 'quantum', 'Quantum Mower', `+${speed(E.quantumPower)} cutting speed and +${E.quantumRadius} m radius.`),
  u('mowers', 'rainbow', 'Rainbow Mower', `Every ${E.rainbowEvery}th puff drops a bonus unit. +${speed(E.rainbowPower)} speed.`),
  u('flight', 'wings', 'Better Wings', '+25% flight capacity per level.'),
  u('flight', 'boots', 'Wind Boots', '+20% air speed and sharper steering.'),
  u('flight', 'feather', 'Feather Pack', 'Fall much more slowly.'),
  u('flight', 'boost', 'Air Boost', 'Press Q to surge upward. 8 s cooldown.'),
  u('flight', 'battery', 'Sky Battery', '+20% flight capacity.'),
  u('flight', 'bounce', 'Cloud Bounce', 'Fall into a cloud to spring up. 2.5 s cooldown.'),
  u('flight', 'glider', 'Emergency Glider', '4 s slow glide when flight runs out. Once per flight, 20 s cooldown.'),
  u('flight', 'super', 'Super Wings', '+50% flight capacity.'),
  u('backpack', 'small', 'Small Bag', `+${E.small} capacity.`),
  u('backpack', 'medium', 'Medium Bag', `+${E.medium} capacity.`),
  u('backpack', 'large', 'Large Bag', `+${E.large} capacity.`),
  u('backpack', 'collector', 'Auto Collector', `+${E.collector} m pickup range.`),
  u('backpack', 'compressor', 'Cloud Compressor', `Packs ${pct(E.compressor - 1)} more units in the same bag.`),
  u('backpack', 'golden', 'Golden Container', `Gold bag: +${E.golden[1]} capacity, then +${E.golden[2] - E.golden[1]} more.`),
  u('backpack', 'qstore', 'Quantum Storage', `+${E.qstore[1]} capacity, then +${E.qstore[2] - E.qstore[1]} more.`),
  u('player', 'speed', 'Movement Speed', '+10% walking speed per level.'),
  u('player', 'sprint', 'Sprint Speed', '+10% sprint speed per level.'),
  u('player', 'jump', 'Jump Height', '+10% jump strength per level.'),
  u('player', 'control', 'Air Control', '+30% air steering per level.'),
  u('player', 'range', 'Collection Range', `+${E.range} m pickup range per level.`),
  u('player', 'interact', 'Interaction Speed', 'Faster pickup and menu actions.'),
];
const c = (slot, id, name, color) => ({ cat: 'cosmetics', slot, id, name, price: COSMETIC_PRICES[id], color });
export const COSMETICS = [
  c('outfit', 'outfit-mint', 'Mint Overalls', '#2fbf9b'), c('outfit', 'outfit-plum', 'Plum Overalls', '#8a4fc4'),
  c('hat', 'hat-cap', 'Sunny Cap', '#ffc933'), c('hat', 'hat-red', 'Cherry Cap', '#e8455a'),
  c('skin', 'skin-ocean', 'Ocean Mower', '#2f8fe0'), c('skin', 'skin-bubble', 'Bubblegum Mower', '#ff6fb5'),
  c('pack', 'pack-leaf', 'Leaf Backpack', '#57b847'), c('pack', 'pack-night', 'Night Backpack', '#33407a'),
  c('trail', 'trail-gold', 'Gold Wing Trail', '#ffd23f'), c('trail', 'trail-rose', 'Rose Wing Trail', '#ff8fc7'),
  c('landing', 'land-star', 'Starburst Landing', '#ffe45c'), c('landing', 'land-aqua', 'Splash Landing', '#5fd8ff'),
];
export const DEFAULT_LOOK = { outfit: '#2f7fd1', hat: '#dfe8f2', skin: '#e84a3c', pack: '#b9784a', trail: null, landing: null };

/** `worlds` is the live set of unlocked worlds, which gates purchases. */
export const createShopState = (worlds = new Set(['meadows'])) => ({ levels: {}, owned: {}, equipped: {}, worlds });
export const look = (s) => Object.fromEntries(Object.entries(DEFAULT_LOOK).map(([slot, color]) =>
  [slot, COSMETICS.find((x) => x.id === s.equipped[slot])?.color ?? color]));

/** Final stats are always rebuilt from base values plus every owned level, so bonuses stack. */
export function computeStats(levels = {}) {
  const n = (id) => levels[id] || 0;
  return {
    power: BASE.power + E.turboPower * n('turbo') + E.doublePower * n('double') + E.quantumPower * n('quantum') + E.rainbowPower * n('rainbow'),
    radius: BASE.radius + E.wideRadius * n('wide') + E.megaRadius * n('mega') + E.quantumRadius * n('quantum'),
    reach: BASE.reach + E.megaReach * n('mega'),
    auto: !!n('auto'), bonusEvery: n('rainbow') ? E.rainbowEvery : 0,
    walk: BASE.walk * (1 + 0.1 * n('speed')), sprint: BASE.sprint * (1 + 0.1 * n('sprint')), jump: BASE.jump * (1 + 0.1 * n('jump')),
    air: BASE.air * (1 + 0.2 * n('boots')), airAccel: BASE.airAccel * (1 + 0.35 * n('boots') + 0.3 * n('control')),
    flight: 1 + E.wings * n('wings') + E.battery * n('battery') + E.superWings * n('super'),
    gravity: n('feather') ? 12 : 18, maxFall: n('feather') ? 6 : 16,
    boost: !!n('boost'), bounce: !!n('bounce'), glider: !!n('glider'),
    capacity: Math.floor((BASE.capacity + E.small * n('small') + E.medium * n('medium') + E.large * n('large') + E.golden[n('golden')]
      + E.qstore[n('qstore')]) * (n('compressor') ? E.compressor : 1)),
    pickup: BASE.pickup + E.collector * n('collector') + E.range * n('range'),
    pull: 1 + 0.35 * n('interact'), lockMs: 750 - 200 * n('interact'),
  };
}

/** The world that still has to be unlocked before the next level can be bought, or null. */
export function gateOf(state, item) {
  const world = item.slot ? null : item.gates[state.levels[item.id] || 0];
  return world && !state.worlds.has(world) ? world : null;
}

export const nextPrice = (s, item) => (item.slot ? (s.owned[item.id] ? null : item.price) : item.prices[s.levels[item.id] || 0] ?? null);
export const isLocked = (s, item) => !!item.requires && !s.levels[item.requires];

/** Buys one level or cosmetic. Returns the price paid, or 0 if refused. */
export function buy(state, economy, id) {
  const item = [...UPGRADES, ...COSMETICS].find((x) => x.id === id);
  if (!item || isLocked(state, item) || gateOf(state, item)) return 0;
  const price = nextPrice(state, item);
  if (price === null || economy.coins < price) return 0;
  economy.coins -= price;
  if (item.slot) {
    state.owned[id] = true;
    state.equipped[item.slot] = id;
  } else state.levels[id] = (state.levels[id] || 0) + 1;
  return price;
}
export function toggleEquip(state, id) {
  const item = COSMETICS.find((x) => x.id === id);
  if (!item || !state.owned[id]) return;
  state.equipped[item.slot] = state.equipped[item.slot] === id ? null : id;
}
