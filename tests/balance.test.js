import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { BASE_PRICE, MULTIPLIERS, WORLD_PRICES, WORLD_ORDER, SHOP_PRICES, UPGRADE_COSTS } from '../src/config.js';
import { UPGRADES, createShopState, computeStats, buy, gateOf } from '../src/upgrades.js';
import { createEconomy, collect, sell, sellAll, used, unitPrice } from '../src/economy.js';
import { WORLDS, worldById, createProgress, unlockWorld, canTravel } from '../src/worlds.js';
import { createBoosts, buyBoost, process as refine, tickBoosts, boostPower, boostRange } from '../src/boosts.js';
import { createShop } from '../src/shop.js';
import { createUI } from '../src/ui.js';
import { simulate, exploration, saleValue } from '../scripts/model.mjs';

test('world prices, base value and all seven multipliers are exactly as designed', () => {
  assert.deepEqual(WORLDS.map((w) => w.price), [0, 100000, 300000, 700000, 1100000, 1500000]);
  assert.deepEqual(WORLDS.map((w) => w.id), WORLD_ORDER);
  assert.equal(BASE_PRICE, 10);
  assert.deepEqual(MULTIPLIERS, { normal: 1, candy: 1.5, storm: 2, golden: 3, rainbow: 4, frost: 5, cosmic: 7.5 });
  for (const [type, m] of Object.entries(MULTIPLIERS)) assert.equal(unitPrice(type), 10 * m);
});

test('worlds unlock only in order, charge once and stay free to revisit', () => {
  const p = createProgress(), e = createEconomy();
  e.coins = 1e8;
  for (const id of WORLD_ORDER.slice(2)) assert.equal(unlockWorld(p, e, id), 0, id);
  assert.equal(e.coins, 1e8);
  for (const id of WORLD_ORDER.slice(1)) {
    const before = e.coins;
    assert.equal(unlockWorld(p, e, id), WORLD_PRICES[id]);
    assert.equal(unlockWorld(p, e, id), 0);
    assert.equal(e.coins, before - WORLD_PRICES[id]);
  }
  for (const id of ['candy', 'meadows', 'candy']) {
    assert.ok(canTravel(p, id));
    p.current = id;
  }
});

test('every upgrade level is refused until its world is unlocked, even by direct call', () => {
  assert.equal(UPGRADES.length, Object.keys(UPGRADE_COSTS).length);
  const worlds = new Set(['meadows']), s = createShopState(worlds), e = createEconomy();
  e.coins = 1e8;
  for (const id of WORLD_ORDER) {
    worlds.add(id);
    for (const u of UPGRADES) while (buy(s, e, u.id)) { /* buy all that is allowed */ }
    for (const u of UPGRADES) {
      const level = s.levels[u.id] || 0;
      assert.equal(level, u.gates.filter((g) => worlds.has(g)).length, `${u.id} in ${id}`);
      if (level < u.prices.length) assert.ok(gateOf(s, u));
    }
  }
});

test('mower, flight, backpack and player tiers open progressively', () => {
  const gate = (id, level = 0) => UPGRADE_COSTS[id].gates[level];
  assert.deepEqual(['turbo', 'wide', 'double', 'mega', 'auto', 'quantum', 'rainbow'].map((id) => gate(id)),
    ['meadows', 'meadows', 'candy', 'storm', 'sunset', 'frost', 'space']);
  assert.deepEqual(['wings', 'boost', 'bounce', 'super'].map((id) => gate(id)), ['meadows', 'candy', 'storm', 'sunset']);
  assert.deepEqual([gate('speed'), gate('control'), gate('speed', 2)], ['meadows', 'candy', 'storm']);
  const cap = (levels) => computeStats(levels).capacity, all = { small: 1, medium: 1, large: 1 };
  assert.deepEqual([cap({}), cap({ small: 1 }), cap({ small: 1, medium: 1 }), cap(all), cap({ ...all, compressor: 1, golden: 1 }),
    cap({ ...all, compressor: 1, golden: 2 }), cap({ ...all, compressor: 1, golden: 2, qstore: 1 }), cap({ ...all, compressor: 1, golden: 2, qstore: 2 })],
  [100, 250, 500, 1000, 1700, 2000, 2550, 3750]);
});

test('each unlock takes roughly the targeted number of full bags', () => {
  const rows = simulate(), target = [20, 20, 20, 16, 12], capacity = [500, 1000, 1700, 2000, 2550];
  rows.forEach((r, i) => {
    assert.equal(r.capacity, capacity[i]);
    assert.ok(Math.abs(r.unlockSales - target[i]) <= 1, `${r.id}: ${r.unlockSales}`);
    // Upgrades add sales, but no stage should need more than double the target.
    assert.ok(r.sales >= target[i] && r.sales <= target[i] * 2, `${r.id}: ${r.sales}`);
  });
  assert.equal(saleValue('meadows', 500), 5000);
  assert.equal(saleValue('frost', 2550), 127500);
});

test('optional treasure is at most 10% of the next unlock', () => {
  WORLD_ORDER.slice(1).forEach((id, i) => assert.ok(exploration(id) <= WORLD_PRICES[WORLD_ORDER[i + 2] ?? 'space'] * 0.1, id));
});

test('boosts charge once, expire, never stack and cannot create Coins', () => {
  const b = createBoosts(), e = createEconomy(500);
  e.coins = 1e6;
  assert.equal(buyBoost(b, e, 'fuel', SHOP_PRICES.candy.fuel), 3000);
  assert.equal(buyBoost(b, e, 'fuel', SHOP_PRICES.candy.fuel), 0);
  assert.equal(buyBoost(b, e, 'magnet'), 0); // no price, no sale
  assert.equal(boostPower(b), 1.3);
  tickBoosts(b, 91);
  assert.equal(boostPower(b), 1);
  assert.equal(boostRange(b), 0);
  for (const id of ['meadows', 'frost']) {
    const { recipe } = worldById(id).factory, coins = e.coins;
    tickBoosts(b, 500);
    e.bag[recipe.type] = recipe.units - 1;
    assert.equal(refine(b, e, recipe), false);
    collect(e, recipe.type, 1);
    assert.equal(refine(b, e, recipe), true);
    assert.equal(refine(b, e, recipe), false);
    assert.equal(e.bag[recipe.type], 0);
    assert.equal(e.coins, coins);
  }
  assert.equal(used(e), 0);
  assert.equal(sellAll(e) + sell(e, 'frost'), 0);
});

test('a double click in the Upgrade Shop charges once, and locked items stay locked', () => {
  const dom = new JSDOM(readFileSync(new URL('../index.html', import.meta.url), 'utf8'));
  globalThis.document = dom.window.document;
  const economy = createEconomy(), state = createShopState();
  economy.coins = 100000;
  const shop = createShop(state, economy, () => {}), ui = createUI(economy, { shop, onSold: () => {}, onClose: () => {} });
  ui.show('shop');
  const press = () => document.querySelector('[data-buy=turbo]').click();
  press();
  press();
  assert.equal(economy.coins, 96000);
  assert.equal(state.levels.turbo, 1);
  assert.ok(document.querySelector('[data-buy=turbo]').disabled);
  assert.match(document.querySelector('#panel-body').textContent, /Unlock Candy Sky/);
  assert.ok(document.querySelector('[data-buy=double]').disabled);
});
