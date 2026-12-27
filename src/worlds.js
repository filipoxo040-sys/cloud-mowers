// World layouts and travel rules. Prices, rewards and recipes come from config.js.
import { WORLD_ORDER, WORLD_PRICES, REWARDS, FACTORY_RECIPES } from './config.js';
const p = (x, y, z, r, depth = 2, extra = {}) => ({ x, y, z, r, depth, ...extra });
const cp = { checkpoint: true };
const bridge = (z, y) => p(0, y, z, 1.7, 0.4, { kind: 'bridge' });
const pad = (x, y, z, bounce) => p(x, y, z, 1.6, 0.4, { kind: 'pad', bounce });
const mover = (x, y, z, range, speed) => p(x, y, z, 3.2, 1, { kind: 'mover', baseX: x, range, speed });
const ledge = (x, y, z, r) => p(x, y, z, r, 0.6);
const ice = (x, y, z, r) => p(x, y, z, r, 0.3, { kind: 'ice', ice: true });
const wind = (x, z, r, fx, fz) => ({ x, z, r, fx, fz });

export const WORLDS = [
  { id: 'meadows', name: 'Cloudy Meadows', ready: true, types: ['normal'],
    blurb: 'Company headquarters on grassy islands.', spawn: { x: 0, y: 0, z: 8 },
    station: { x: 8.3, y: 0, z: -1.1 }, portal: { x: 5, y: 0, z: 2.5 },
    factory: { x: 0, y: 0, z: 17 } },
  { id: 'candy', name: 'Candy Sky', ready: true, types: ['candy'],
    blurb: 'Cotton-candy fields, bounce pads, plank bridges and a hidden island.', spawn: { x: 0, y: 0, z: 8 },
    station: { x: 8, y: 0, z: -1 }, portal: { x: -8, y: 0, z: 3 },
    sky: { wisps: 0.85, wisp: 0xffe4f4, top: 0x8a5fd6, horizon: 0xffc4e4, fog: 0xf7c6ea, hemi: 0xffe0f4, ground: 0xc98ab8, sun: 0xfff0e0, light: 1.5, power: 2.2 },
    theme: { style: 'candy', grass: [0xff9fcb, 0xffc9e2], lip: 0xfff3f8, rock: [0xb86a8a, 0xd9937a, 0x8d5a9e, 0x6c4a8f], boulder: 0xc58bd0 },
    platforms: [p(0, 0, 0, 14, 3, cp), p(0, 3, -34, 10, 2, cp), p(28, 9, -40, 8), p(-26, 12, -44, 8, 2, cp), p(34, -3, 4, 5, 1.5),
      p(0, 20, -70, 9), p(16, 1, 8, 3.5, 1), bridge(-14.8, 0.6), bridge(-17.4, 1.2), bridge(-20, 1.8), bridge(-22.6, 2.4), bridge(-24.6, 3),
      pad(-7, 0, -6, 17), pad(-4, 3, -39, 23)],
    // [type, x, y, z, radiusX, radiusY, radiusZ, puffs]
    clouds: [['candy', 0, 2, -9, 4, 1.5, 3, 80], ['candy', -8, 8, -6, 3, 1.5, 3, 55], ['candy', 6, 6, -34, 4, 2, 4, 90],
      ['candy', 28, 11, -42, 4, 2, 3, 80], ['candy', -26, 14, -46, 4, 2, 4, 90], ['candy', 0, 23, -70, 6, 3, 5, 190]],
    winds: [],
    chests: [{ id: 'c1', x: 31, y: 9, z: -42 }, { id: 'c2', x: 35, y: -3, z: 5, type: 'candy' },
      { id: 'c3', x: 3, y: 20, z: -73 }],
    gems: [[0, 2.2, -17.4], [0, 3.6, -22.6], [-7, 7, -6], [24, 10, -37], [-26, 13, -41], [34, -2, 2]],
    cannons: [{ x: 6, y: 0, z: 9, to: { x: -23, y: 12, z: -41 } }], market: { x: 16, y: 1, z: 8 } },
  { id: 'storm', name: 'Storm Zone', ready: true, types: ['storm'],
    blurb: 'Crosswinds, drifting platforms, lightning and dark thunderclouds.', spawn: { x: 0, y: 0, z: 8 },
    station: { x: 8, y: 0, z: -1 }, portal: { x: -8, y: 0, z: 3 },
    sky: { wisps: 0.95, wisp: 0x6a5f9a, sunSize: 3000, top: 0x141a3d, horizon: 0x56508c, fog: 0x454272, hemi: 0xaab4ff, ground: 0x4a3f66, sun: 0xb9c4ff, light: 1.5, power: 1.4 },
    theme: { style: 'storm', grass: [0x3f6b6a, 0x5c8a7a], lip: 0x34575c, rock: [0x4a4462, 0x3b3654, 0x2f2b45, 0x252238], boulder: 0x3d3858 },
    platforms: [p(0, 0, 0, 13, 3, cp), p(0, 4, -38, 9, 2, cp), p(-30, 8, -56, 8), p(30, 10, -62, 9, 2, cp), p(-36, -4, 6, 5, 1.5),
      p(0, 16, -86, 8), mover(0, 1.5, -21, 7, 0.6), mover(15, 7, -52, 7, 0.5)],
    clouds: [['storm', 0, 2, -7, 3.5, 1.5, 3, 70], ['storm', 0, 7, -38, 4, 2, 4, 90], ['storm', -16, 9, -46, 3, 2, 3, 60],
      ['storm', -30, 11, -58, 4, 2, 3, 80], ['storm', 30, 13, -64, 4, 2, 4, 90], ['storm', 0, 19, -88, 6, 3, 5, 180]],
    // Every wind is weaker than walking speed, so it can always be fought.
    winds: [wind(0, -21, 10, 3.2, 0), wind(20, -56, 10, 0, 3), wind(-16, -48, 9, -2.5, 0)],
    chests: [{ id: 's1', x: -33, y: 8, z: -58 }, { id: 's2', x: -37, y: -4, z: 7, type: 'storm' },
      { id: 's3', x: 3, y: 16, z: -89 }],
    gems: [[0, 4, -21], [15, 9.5, -52], [-16, 12, -48], [30, 11, -58], [-36, -3, 4], [0, 17, -82]] },
  { id: 'sunset', name: 'Sunset Heights', ready: true, types: ['golden', 'rainbow'],
    blurb: 'Huge islands, long flights, golden and rainbow fields, a sky arch.', spawn: { x: 0, y: 0, z: 9 },
    station: { x: 9, y: 0, z: -1 }, portal: { x: -9, y: 0, z: 4 },
    sky: { wisps: 0.7, wisp: 0xffc48a, sunSize: 260, dir: [-0.25, 0.38, -0.85], top: 0x5a3f8f, horizon: 0xff9a62, fog: 0xf0a184, hemi: 0xffd9c0, ground: 0x8a5a70, sun: 0xffb45e, light: 1.3, power: 2.8 },
    theme: { style: 'sunset', grass: [0xbfa038, 0xe8c65a], lip: 0xa8822f, rock: [0xa8603f, 0x8a4a55, 0x6e3f60, 0x523460], boulder: 0x8a5a6a },
    platforms: [p(0, 0, 0, 16, 3, cp), p(0, 6, -58, 14, 3, cp), p(48, 12, -48, 11), p(-44, 16, -70, 12, 3, cp), p(-40, -5, 14, 5, 1.5),
      p(8, 26, -104, 9), ledge(0, 3, -30, 3), ledge(24, 9, -55, 3), ledge(-22, 12, -70, 3), p(21, 4, 8, 3.5, 1)],
    clouds: [['golden', 0, 2, -10, 3.5, 1.5, 3, 70], ['rainbow', 0, 9, -60, 6, 2, 4, 130], ['golden', 48, 14, -50, 4, 2, 4, 90],
      ['rainbow', -44, 19, -74, 5, 2, 4, 100], ['rainbow', -22, 16, -70, 3, 1.5, 3, 55], ['golden', 8, 29, -105, 5, 3, 4, 140]],
    winds: [wind(0, -30, 11, 0, -3), wind(26, -52, 10, 3, 0)],
    chests: [{ id: 'g1', x: 52, y: 12, z: -51 }, { id: 'g2', x: -42, y: -5, z: 15, type: 'golden' },
      { id: 'g3', x: 11, y: 26, z: -108 }],
    gems: [[0, 5, -30], [24, 11, -55], [-22, 14, -70], [6, 8, -58], [-40, -3, 11], [8, 33, -104]],
    cannons: [{ x: -10, y: 0, z: -8, to: { x: 4, y: 6, z: -50 } }], market: { x: 21, y: 4, z: 8 } },
  { id: 'frost', name: 'Frost Cloud', ready: true, types: ['frost'],
    blurb: 'Snowy islands, slippery ice, frozen bridges and a crystal spire.', spawn: { x: 0, y: 0, z: 8 },
    station: { x: 8, y: 0, z: -1 }, portal: { x: -9, y: 0, z: 4 },
    sky: { wisps: 0.45, aurora: 0.75, dir: [0.6, 0.6, -0.3], top: 0x3f7fc4, horizon: 0xdff3ff, fog: 0xd4ecfb, hemi: 0xeaf7ff, ground: 0x9ab8d0, sun: 0xfff6ea, light: 0.95, power: 1.7 },
    theme: { style: 'frost', grass: [0xb9d6ee, 0xeef7ff], lip: 0xd6ecff, rock: [0x9fc4e4, 0x7ea6cf, 0x6488b6, 0x4f6f9a], boulder: 0xbfe0f5 },
    platforms: [p(0, 0, 0, 14, 3, cp), p(0, 3, -35, 11, 3, cp), p(30, 9, -46, 9), p(-30, 12, -52, 10, 2, cp), p(32, -4, 8, 5, 1.5),
      p(-4, 18, -76, 9), ...[-14.8, -17.4, -20, -22.6, -24.6].map((z, i) => ({ ...bridge(z, 0.6 * (i + 1)), ice: true })),
      ice(-7, 0, -4, 5), ice(5, 3, -39, 5), ice(-28, 12, -52, 6)],
    clouds: [['frost', 0, 2, -9, 4, 1.5, 3, 80], ['frost', -2, 6, -37, 4, 2, 4, 90], ['frost', 30, 12, -48, 4, 2, 3, 80],
      ['frost', -30, 15, -54, 4, 2, 4, 90], ['frost', 10, 9, -56, 3, 1.5, 3, 60], ['frost', -4, 21, -78, 6, 3, 5, 170]],
    winds: [],
    chests: [{ id: 'f1', x: 33, y: 9, z: -49 }, { id: 'f2', x: 33, y: -4, z: 9, type: 'frost' },
      { id: 'f3', x: -1, y: 18, z: -80 }],
    gems: [[0, 3, -20], [-7, 1.5, -4], [30, 11, -43], [-30, 14, -48], [32, -2, 6], [-4, 20, -72]],
    factory: { x: 6, y: 3, z: -31 } },
  { id: 'space', name: 'Space Nimbus', ready: true, types: ['cosmic'],
    blurb: 'Nebulae, low-gravity fields, a ringed planet and cosmic clouds.', spawn: { x: 0, y: 0, z: 8 },
    station: { x: 7, y: 0, z: -1 }, portal: { x: -7, y: 0, z: 4 },
    sky: { wisps: 0, nebula: 0.65, sunSize: 2500, top: 0x070720, horizon: 0x3b1f6e, fog: 0x24164a, hemi: 0xbda8ff, ground: 0x3a2a6a, sun: 0xd8c8ff, light: 1.5, power: 1.6 },
    theme: { style: 'space', grass: [0x3b2d7a, 0x6a52c4], lip: 0x8f6cf0, rock: [0x2c2456, 0x241d48, 0x1c163a, 0x15102c], boulder: 0x4b3a8a },
    platforms: [p(0, 0, 0, 12, 3, cp), p(0, 8, -40, 9, 2, cp), p(34, 16, -50, 8), p(-32, 20, -62, 9, 2, cp), p(-30, -6, 10, 5, 1.5),
      p(0, 34, -92, 10), ledge(0, 4, -22, 3), ledge(18, 12, -46, 3), ledge(-16, 27, -80, 3), p(17, 3, 9, 3.5, 1)],
    clouds: [['cosmic', 0, 2, -8, 3.5, 1.5, 3, 70], ['cosmic', 0, 11, -42, 4, 2, 4, 90], ['cosmic', 34, 19, -52, 4, 2, 3, 80],
      ['cosmic', -32, 23, -64, 4, 2, 4, 90], ['cosmic', -16, 30, -80, 3, 2, 3, 60], ['cosmic', 0, 38, -94, 7, 3, 5, 190]],
    winds: [],
    // Gravity is weaker inside these columns. The flight meter drains as usual.
    lowG: [{ x: 0, z: -22, r: 13, y0: -5, y1: 30 }, { x: -12, z: -76, r: 20, y0: 12, y1: 55 }],
    chests: [{ id: 'n1', x: 37, y: 16, z: -53 }, { id: 'n2', x: -29, y: -6, z: 11, type: 'cosmic' },
      { id: 'n3', x: 3, y: 34, z: -96 }],
    gems: [[0, 7, -22], [18, 14, -46], [-16, 29, -80], [3, 10, -36], [-30, -4, 8], [0, 41, -88]],
    cannons: [{ x: 6, y: 8, z: -44, to: { x: -26, y: 20, z: -60 } }], market: { x: 17, y: 3, z: 9 } },
];
for (const world of WORLDS) {
  world.price = WORLD_PRICES[world.id];
  const reward = REWARDS[world.id];
  if (reward) {
    world.chests.forEach((chest, i) => Object.assign(chest, reward.chests[i]));
    world.gemValue = reward.gem;
  }
  if (world.factory) world.factory.recipe = FACTORY_RECIPES[world.id];
}

export const worldById = (id) => WORLDS.find((w) => w.id === id);

export const createProgress = () => ({ current: 'meadows', unlocked: new Set(['meadows']), opened: new Set(), checkpoints: {} });

/** The world that must be unlocked first, or null. */
export function previousLocked(progress, id) {
  const before = WORLD_ORDER[WORLD_ORDER.indexOf(id) - 1];
  return before && !progress.unlocked.has(before) ? worldById(before) : null;
}

/** Returns the Coins paid, or 0 if refused. Worlds unlock in order and only once. */
export function unlockWorld(progress, economy, id) {
  const world = worldById(id);
  if (!world?.ready || progress.unlocked.has(id) || previousLocked(progress, id) || economy.coins < world.price) return 0;
  economy.coins -= world.price;
  progress.unlocked.add(id);
  return world.price;
}
export const canTravel = (progress, id) => progress.unlocked.has(id) && progress.current !== id;

/** Moves drifting platforms and carries a player standing on one. */
export function movePlatforms(platforms, time, player) {
  for (const s of platforms) {
    if (!s.range) continue;
    const x = s.baseX + Math.sin(time * s.speed) * s.range;
    if (player.grounded && player.ground === s) player.x += x - s.x;
    s.x = x;
  }
}

/** One-time rewards: true only the first time an id is claimed. */
export const claim = (progress, id) => !progress.opened.has(id) && !!progress.opened.add(id);
