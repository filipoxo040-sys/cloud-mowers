// The one place for economy and balance numbers. No DOM or Three.js.
export const BASE_PRICE = 10; // Coins per Normal Cloud unit
export const MULTIPLIERS = { normal: 1, candy: 1.5, storm: 2, golden: 3, rainbow: 4, frost: 5, cosmic: 7.5 };

export const WORLD_ORDER = ['meadows', 'candy', 'storm', 'sunset', 'frost', 'space'];
export const WORLD_PRICES = { meadows: 0, candy: 100_000, storm: 300_000, sunset: 700_000, frost: 1_100_000, space: 1_500_000 };

export const BASE = { capacity: 100, power: 0.6, radius: 1.25, reach: 2.4, pickup: 3, walk: 6, sprint: 10, jump: 7.5, air: 7.5, airAccel: 22 };

export const EFFECTS = {
  turboPower: 0.2, doublePower: 0.35, quantumPower: 1.5, rainbowPower: 0.5,
  wideRadius: 0.45, megaRadius: 1.1, quantumRadius: 0.4, megaReach: 0.6, rainbowEvery: 5,
  wings: 0.25, battery: 0.2, superWings: 0.5,
  small: 150, medium: 250, large: 500, golden: [0, 360, 600], qstore: [0, 440, 1400], compressor: 1.25,
  collector: 2, range: 0.6,
};

// [price per level], [world that must be unlocked for each level], required item
const item = (prices, gates, requires) => ({ prices, gates, requires });
export const UPGRADE_COSTS = {
  basic: item([], []),
  turbo: item([4_000, 20_000, 60_000], ['meadows', 'candy', 'storm']),
  wide: item([8_000], ['meadows']),
  double: item([30_000], ['candy'], 'turbo'),
  mega: item([80_000], ['storm'], 'wide'),
  auto: item([160_000], ['sunset'], 'double'),
  quantum: item([260_000], ['frost'], 'mega'),
  rainbow: item([650_000], ['space'], 'quantum'),
  wings: item([5_000, 25_000], ['meadows', 'candy']),
  boots: item([5_000], ['meadows']),
  feather: item([7_000], ['meadows']),
  boost: item([25_000], ['candy']),
  battery: item([35_000], ['candy']),
  bounce: item([55_000], ['storm']),
  glider: item([70_000], ['storm']),
  super: item([150_000], ['sunset'], 'wings'),
  small: item([3_000], ['meadows']),
  medium: item([10_000], ['meadows'], 'small'),
  large: item([35_000], ['candy'], 'medium'),
  collector: item([22_000], ['candy']),
  compressor: item([50_000], ['storm'], 'medium'),
  golden: item([80_000, 120_000], ['storm', 'sunset'], 'large'),
  qstore: item([180_000, 450_000], ['frost', 'space'], 'golden'),
  speed: item([2_000, 12_000, 45_000], ['meadows', 'candy', 'storm']),
  sprint: item([2_000, 12_000, 45_000], ['meadows', 'candy', 'storm']),
  jump: item([3_000, 15_000, 55_000], ['meadows', 'candy', 'storm']),
  control: item([12_000, 40_000], ['candy', 'storm']),
  range: item([3_000, 18_000, 55_000], ['meadows', 'candy', 'storm']),
  interact: item([15_000, 45_000], ['candy', 'storm']),
};
export const COSMETIC_PRICES = {
  'outfit-mint': 8_000, 'outfit-plum': 40_000, 'hat-cap': 5_000, 'hat-red': 20_000, 'skin-ocean': 15_000, 'skin-bubble': 30_000,
  'pack-leaf': 10_000, 'pack-night': 25_000, 'trail-gold': 30_000, 'trail-rose': 30_000, 'land-star': 12_000, 'land-aqua': 12_000,
};

export const BOOST_EFFECTS = { fuel: { power: 1.3, seconds: 90 }, magnet: { range: 3, seconds: 120 } };
export const SHOP_PRICES = { candy: { fuel: 3_000, magnet: 2_000 }, sunset: { fuel: 14_000, magnet: 9_000 }, space: { fuel: 30_000, magnet: 20_000 } };
export const FACTORY_RECIPES = {
  meadows: { type: 'normal', units: 40, gives: ['fuel'] },
  frost: { type: 'frost', units: 120, gives: ['fuel', 'magnet'] },
};

// Optional treasure: chest rewards in world order, and Coins per collectible (six per world).
export const REWARDS = {
  candy: { chests: [{ coins: 8_000 }, { amount: 40 }, { coins: 12_000 }], gem: 600 },
  storm: { chests: [{ coins: 20_000 }, { amount: 40 }, { coins: 25_000 }], gem: 1_500 },
  sunset: { chests: [{ coins: 35_000 }, { amount: 30 }, { coins: 40_000 }], gem: 2_500 },
  frost: { chests: [{ coins: 45_000 }, { amount: 30 }, { coins: 55_000 }], gem: 4_000 },
  space: { chests: [{ coins: 45_000 }, { amount: 30 }, { coins: 55_000 }], gem: 5_000 },
};
