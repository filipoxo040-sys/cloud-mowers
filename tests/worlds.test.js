import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WORLDS, worldById, createProgress, unlockWorld, canTravel, movePlatforms } from '../src/worlds.js';
import { createEconomy, collect, sell } from '../src/economy.js';
import { createClouds } from '../src/clouds.js';
import { createPlayer, stepPlayer } from '../src/physics.js';
import { computeStats } from '../src/upgrades.js';
import { panelAction } from '../src/keys.js';

test('unlocking charges once; locked and unfinished worlds are refused', () => {
  const progress = createProgress(), e = createEconomy();
  e.coins = 99999;
  assert.equal(unlockWorld(progress, e, 'candy'), 0);
  assert.equal(canTravel(progress, 'candy'), false);
  e.coins = 1e6;
  assert.equal(unlockWorld(progress, e, 'candy'), 100000);
  assert.equal(unlockWorld(progress, e, 'candy'), 0);
  assert.equal(unlockWorld(progress, e, 'nowhere'), 0);
  assert.equal(e.coins, 900000);
  assert.ok(canTravel(progress, 'candy'));
  assert.ok(WORLDS.every((w, i) => !i || w.price > WORLDS[i - 1].price));
});
test('each new world grows only its own cloud, which can be cut and sold', () => {
  for (const [id, price] of [['candy', 15], ['storm', 20]]) {
    const clouds = createClouds(new THREE.Scene(), worldById(id).clouds), e = createEconomy();
    assert.ok(clouds.list.every((c) => c.key === id));
    const { removed } = clouds.update(clouds.list[0].mesh.position.clone(), 1);
    assert.equal(removed[0].type, id);
    collect(e, removed[0].type, 1);
    assert.equal(sell(e, id), price);
  }
});
const run = (world, player, input = {}, seconds = 1) => {
  const events = [];
  for (let i = 0; i < seconds * 60; i++) events.push(...stepPlayer(player, { yaw: 0, ...input }, world.platforms, 1 / 60, computeStats(), world.winds));
  return events;
};
test('bounce pads launch and bridges can be walked', () => {
  const candy = worldById('candy');
  const bounced = createPlayer({ x: -7, y: 0, z: -6 });
  assert.ok(run(candy, bounced, {}, 0.5).includes('spring') && bounced.y > 4);
  const walker = createPlayer({ x: 0, y: 0, z: -12 });
  run(candy, walker, { forward: true }, 2.5);
  assert.ok(walker.y > 2.5 && walker.z < -24);
});
test('wind pushes the player but drains flight as normal', () => {
  const storm = worldById('storm'), p = createPlayer({ x: 0, y: 30, z: -21 });
  p.grounded = false;
  run(storm, p, { space: true });
  assert.ok(p.x > 2.5 && p.meter < 0.95);
});
test('drifting platforms carry a standing player', () => {
  const platforms = worldById('storm').platforms.map((s) => ({ ...s })), s = platforms.find((x) => x.range);
  const p = createPlayer({ x: s.x, y: s.y, z: s.z });
  for (let i = 0; i < 180; i++) {
    movePlatforms(platforms, i / 60, p);
    stepPlayer(p, { yaw: 0 }, platforms, 1 / 60);
  }
  assert.ok(p.grounded && Math.abs(p.x - s.x) < 0.2 && s.x > 5);
});
test('E opens the portal only when beside it', () => {
  assert.equal(panelAction('KeyE', false, null, false, false, true), 'open:portal');
  assert.equal(panelAction('KeyE', false, null, false, false, false), 'ignore');
});
