// Economy simulation that uses the game's own purchase, unlock, selling and mowing code.
import * as THREE from 'three';
import { WORLD_ORDER, SHOP_PRICES } from '../src/config.js';
import { createShopState, computeStats, buy, UPGRADES } from '../src/upgrades.js';
import { createEconomy, collect, sell, unitPrice } from '../src/economy.js';
import { worldById, createProgress, unlockWorld } from '../src/worlds.js';
import { createClouds } from '../src/clouds.js';

export const NAMES = Object.fromEntries(UPGRADES.map((u) => [u.id, u.name]));
/** What a sensible player buys during each stage, in order. */
export const PLAN = {
  meadows: ['small', 'turbo', 'medium', 'range', 'speed', 'wings'],
  candy: ['large', 'wide', 'turbo', 'double'],
  storm: ['compressor', 'golden', 'mega'],
  sunset: ['golden', 'auto'],
  frost: ['qstore', 'quantum'],
  space: ['qstore', 'rainbow'],
};

/** Puff counts per material in a world, from its real cloud layout. */
export function supply(id) {
  if (id === 'meadows') return { normal: 1078 };
  const out = {};
  for (const c of worldById(id).clouds) out[c[0]] = (out[c[0]] || 0) + Math.round(c[7] * 1.4);
  return out;
}
export function saleValue(id, capacity) {
  const s = supply(id), total = Object.values(s).reduce((a, b) => a + b, 0);
  return Math.round(Object.entries(s).reduce((sum, [type, n]) => sum + capacity * (n / total) * unitPrice(type), 0));
}

export function exploration(id) {
  const w = worldById(id);
  if (!w.chests) return 0;
  return w.chests.reduce((sum, c) => sum + (c.coins || 0) + (c.amount || 0) * (c.type ? unitPrice(c.type) : 0), 0) + w.gems.length * w.gemValue;
}

/** Plays the five unlock stages, selling full bags and buying the plan. */
export function simulate({ plan = PLAN, treasure = false } = {}) {
  const progress = createProgress(), shop = createShopState(progress.unlocked), economy = createEconomy(), rows = [];
  for (let i = 0; i < 5; i++) {
    const id = WORLD_ORDER[i], next = worldById(WORLD_ORDER[i + 1]);
    let sales = 0, spent = 0, earned = 0;
    if (treasure) { economy.coins += exploration(id); earned += exploration(id); }
    const bought = [], queue = [...plan[id]];
    const fill = () => {
      economy.capacity = computeStats(shop.levels).capacity;
      const s = supply(id), total = Object.values(s).reduce((a, b) => a + b, 0), types = Object.keys(s);
      let left = economy.capacity;
      types.forEach((type, k) => {
        const units = k === types.length - 1 ? left : Math.round(economy.capacity * (s[type] / total));
        left -= collect(economy, type, units);
      });
      for (const type of types) earned += sell(economy, type);
      sales++;
    };
    const afford = (price) => { while (economy.coins < price) fill(); };
    while (queue.length) {
      const item = UPGRADES.find((u) => u.id === queue[0]);
      const price = item.prices[shop.levels[item.id] || 0];
      afford(price);
      if (buy(shop, economy, queue.shift()) !== price) throw new Error(`Refused: ${item.id} in ${id}`);
      spent += price;
      bought.push(item.name);
    }
    afford(next.price);
    if (unlockWorld(progress, economy, next.id) !== next.price) throw new Error(`Unlock refused: ${next.id}`);
    const capacity = computeStats(shop.levels).capacity, full = saleValue(id, capacity);
    rows.push({ id, next: next.id, price: next.price, capacity, full, unlockSales: next.price / full, sales, spent, earned, bought, levels: { ...shop.levels } });
  }
  return rows;
}

/** Puffs per second when the real mowing code is aimed perfectly at the nearest puff. */
export function mowRate(id, levels, seconds = 20) {
  const s = computeStats(levels), layout = id === 'meadows' ? undefined : worldById(id).clouds;
  const clouds = createClouds(new THREE.Scene(), layout);
  let tip = clouds.list[0].mesh.position.clone(), removed = 0;
  for (let t = 0; t < seconds; t += 0.1) {
    tip = clouds.nearest(tip, 200) ?? tip;
    removed += clouds.update(tip, 0.1, s.radius, s.power).removed.length;
  }
  return removed / seconds;
}
export const boostPrices = SHOP_PRICES;
