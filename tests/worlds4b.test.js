import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WORLDS, worldById, createProgress, claim } from '../src/worlds.js';
import { createEconomy, collect, sell } from '../src/economy.js';
import { createClouds } from '../src/clouds.js';
import { createPlayer, stepPlayer, launch } from '../src/physics.js';
import { computeStats } from '../src/upgrades.js';
import { createBoosts, buyBoost, process as refine } from '../src/boosts.js';

const onLand = (w, at) => (w.id === 'meadows' ? Math.hypot(at.x, at.z) < 22 && at.y === 0
  : w.platforms.some((s) => !s.range && s.y === at.y && Math.hypot(at.x - s.x, at.z - s.z) < s.r));

test('all six worlds are built and every spawn, station, chest and feature stands on solid ground', () => {
  assert.equal(WORLDS.filter((w) => w.ready).length, 6);
  for (const w of WORLDS) {
    const spots = [w.spawn, w.station, w.portal, w.factory, w.market, ...(w.chests || []), ...(w.cannons || []), ...(w.cannons || []).map((c) => c.to)];
    for (const at of spots.filter(Boolean)) assert.ok(onLand(w, at), `${w.id} ${JSON.stringify(at)}`);
  }
});
test('golden, rainbow, frost and cosmic clouds are cut, regrow, collected and sold at their value', () => {
  for (const [id, key, price] of [['sunset', 'golden', 30], ['sunset', 'rainbow', 40], ['frost', 'frost', 50], ['space', 'cosmic', 75]]) {
    const clouds = createClouds(new THREE.Scene(), worldById(id).clouds), e = createEconomy();
    const c = clouds.list.find((x) => x.key === key);
    const { removed } = clouds.update(c.mesh.position.clone(), 2);
    assert.equal(removed[0].type, key);
    for (let i = 0; i < 60; i++) clouds.update(null, 1);
    assert.ok(c.puffs.every((p) => p.size === 1));
    collect(e, key, 2);
    assert.equal(sell(e, key), price * 2);
  }
});
const floor = [{ x: 0, y: 0, z: 0, r: 500, depth: 2 }];
test('ice keeps the player sliding; snow and grass stop quickly', () => {
  const slide = (ice) => {
    const p = createPlayer({ x: 0, y: 0, z: 0 }), ground = [{ ...floor[0], ice }];
    for (let i = 0; i < 60; i++) stepPlayer(p, { yaw: 0, forward: true }, ground, 1 / 60);
    const z = p.z;
    for (let i = 0; i < 120; i++) stepPlayer(p, { yaw: 0 }, ground, 1 / 60);
    assert.equal(Math.hypot(p.vx, p.vz), 0);
    return z - p.z;
  };
  assert.ok(slide(false) < 0.5 && slide(true) > 1.5 && slide(true) < 4);
});
test('low gravity jumps higher and falls slower without changing flight drain', () => {
  const zone = [{ x: 0, z: 0, r: 50, y0: -5, y1: 500 }];
  const run = (lowG, input, start, seconds) => {
    const p = Object.assign(createPlayer({ x: 0, y: 0, z: 0 }), start);
    for (let i = 0; i < seconds * 60; i++) stepPlayer(p, { yaw: 0, ...input, jumpPressed: !i && input.jumpPressed }, [], 1 / 60, computeStats(), [], lowG);
    return p;
  };
  const air = { y: 100, grounded: false };
  assert.ok(run(zone, { jumpPressed: true }, {}, 0.6).y > run([], { jumpPressed: true }, {}, 0.6).y + 1);
  assert.ok(run(zone, {}, air, 2).y > run([], {}, air, 2).y + 10);
  assert.equal(run(zone, { space: true }, air, 3).meter, run([], { space: true }, air, 3).meter);
});
test('every cannon lands the player on the ground with the flight meter untouched', () => {
  for (const w of WORLDS) for (const c of w.cannons || []) {
    const p = createPlayer({ x: c.x, y: c.y, z: c.z }), events = [];
    launch(p, c.to);
    for (let i = 0; i < 240; i++) events.push(...stepPlayer(p, { yaw: 0 }, w.platforms, 1 / 60));
    assert.ok(events.includes('arrive') && p.grounded && !p.launch && p.meter === 1, w.id);
    assert.ok(Math.abs(p.y - c.to.y) < 0.01 && !events.includes('respawn'), w.id);
  }
});
test('floating shop and factory charge once; rewards are claimed once', () => {
  const b = createBoosts(), e = createEconomy();
  e.coins = 1000;
  const fuelPrice = 600;
  assert.equal(buyBoost(b, e, 'fuel', fuelPrice), 600);
  assert.equal(buyBoost(b, e, 'fuel', fuelPrice), 0);
  assert.equal(e.coins, 400);
  const recipe = worldById('frost').factory.recipe;
  e.capacity = 500;
  collect(e, 'frost', 145);
  assert.equal(refine(b, e, recipe), false); // fuel still running
  b.fuel = 0;
  assert.equal(refine(b, e, recipe), true);
  assert.equal(refine(b, e, recipe), false);
  assert.equal(e.bag.frost, 25);
  assert.equal(e.coins, 400);
  const progress = createProgress();
  assert.ok(claim(progress, 'x') && !claim(progress, 'x'));
});
