import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { UPGRADES, COSMETICS, createShopState, computeStats, buy } from '../src/upgrades.js';
import { createEconomy } from '../src/economy.js';
import { createPlayer, stepPlayer } from '../src/physics.js';
import { createClouds } from '../src/clouds.js';
import { panelAction } from '../src/keys.js';

const ALL = new Set(['meadows', 'candy', 'storm', 'sunset', 'frost', 'space']);
const rich = () => { const e = createEconomy(); e.coins = 1e7; return e; };

test('every upgrade level changes a stat; purchases are charged once and capped', () => {
  const s = createShopState(ALL), e = rich();
  for (const item of UPGRADES) {
    for (const price of item.prices) {
      const before = JSON.stringify(computeStats(s.levels)), coins = e.coins;
      assert.equal(buy(s, e, item.id), price, item.id);
      assert.equal(e.coins, coins - price);
      assert.notEqual(JSON.stringify(computeStats(s.levels)), before, item.id);
    }
    assert.equal(buy(s, e, item.id), 0);
  }
});
test('locked or unaffordable purchases are refused', () => {
  const s = createShopState(ALL), e = createEconomy();
  e.coins = 2999;
  assert.equal(buy(s, e, 'small'), 0);
  e.coins = 1e6;
  assert.equal(buy(s, e, 'medium'), 0);
  assert.equal(e.coins, 1e6);
});
test('flight and backpack bonuses stack', () => {
  assert.ok(Math.abs(computeStats({ wings: 1, battery: 1, super: 1 }).flight - 1.95) < 1e-9);
  assert.equal(computeStats({ small: 1, medium: 1, large: 1, golden: 2, qstore: 1 }).capacity, 2040);
  assert.equal(computeStats({ small: 1, medium: 1, large: 1, golden: 2, qstore: 1, compressor: 1 }).capacity, 2550);
});
test('cosmetics give no gameplay advantage', () => {
  const s = createShopState(ALL), e = rich();
  for (const item of COSMETICS) assert.ok(buy(s, e, item.id) > 0 && !buy(s, e, item.id));
  assert.deepEqual(computeStats(s.levels), computeStats());
});

const run = (levels, input, start = {}, seconds = 1) => {
  const p = Object.assign(createPlayer(), start), events = [];
  const floor = [{ x: 0, y: 0, z: 0, r: 200, depth: 2 }];
  for (let i = 0; i < seconds * 60; i++) {
    events.push(...stepPlayer(p, { yaw: 0, ...input, jumpPressed: !i && input.jumpPressed, boostPressed: !i && input.boostPressed },
      floor, 1 / 60, computeStats(levels)));
  }
  return { p, events };
};
const sky = { y: 100, grounded: false };

test('player, wing, boot and feather upgrades change real movement', () => {
  assert.ok(run({ speed: 3 }, { forward: true }).p.z < run({}, { forward: true }).p.z - 1);
  assert.ok(run({ sprint: 3 }, { forward: true, shift: true }).p.z < run({}, { forward: true, shift: true }).p.z - 2);
  assert.ok(run({ jump: 3 }, { jumpPressed: true }, {}, 0.3).p.y > run({}, { jumpPressed: true }, {}, 0.3).p.y);
  assert.ok(run({ boots: 1, control: 2 }, { forward: true }, sky).p.z < run({}, { forward: true }, sky).p.z - 1);
  assert.ok(run({ wings: 2 }, { space: true }, sky, 3).p.meter > run({}, { space: true }, sky, 3).p.meter);
  assert.ok(run({ feather: 1 }, {}, sky, 2).p.y > run({}, {}, sky, 2).p.y + 8);
});
test('Air Boost, Cloud Bounce and Emergency Glider work within their limits', () => {
  const boosted = run({ boost: 1 }, { boostPressed: true }, sky, 0.5);
  assert.ok(boosted.p.y > 104 && boosted.p.boostCd > 7);
  stepPlayer(boosted.p, { yaw: 0, boostPressed: true }, [], 1 / 60, computeStats({ boost: 1 }));
  assert.equal(boosted.p.boostTime > 0.4, false);
  const bounced = run({ bounce: 1 }, { onCloud: true }, { ...sky, vy: -8, meter: 0.5 }, 0.1);
  assert.ok(bounced.p.vy > 8 && bounced.p.meter < 0.5);
  const glide = run({ glider: 1 }, {}, { ...sky, meter: 0.001 }, 2);
  assert.ok(glide.p.vy >= -2.5 && glide.events.filter((x) => x === 'glider').length === 1);
  assert.ok(run({ glider: 1 }, {}, { ...sky, meter: 0.001 }, 6).p.vy < -10);
});
test('mower upgrades cut faster and wider on real clouds', () => {
  const cut = (levels) => {
    const clouds = createClouds(new THREE.Scene()), s = computeStats(levels);
    const result = clouds.update(clouds.list[0].mesh.position.clone(), 0.1, s.radius, s.power);
    return { hit: result.cut.length, left: clouds.list[0].puffs.reduce((n, p) => n + p.size, 0) };
  };
  const base = cut({});
  assert.ok(cut({ turbo: 3 }).left < base.left && cut({ quantum: 1 }).left < base.left);
  assert.ok(cut({ wide: 1 }).hit > base.hit && cut({ wide: 1, mega: 1 }).hit > cut({ wide: 1 }).hit);
});
test('E picks the nearby building and does nothing while the shop is open', () => {
  assert.equal(panelAction('KeyE', false, null, false, true), 'open:shop');
  assert.equal(panelAction('KeyE', false, 'shop', false, true), null);
  assert.equal(panelAction('Escape', false, 'shop', false, true), 'pause');
});
