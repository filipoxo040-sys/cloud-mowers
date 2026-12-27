import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CLOUD_TYPES, makePuffs, removedFraction, regrow } from '../src/mowing.js';
import { createClouds } from '../src/clouds.js';
import { createEconomy, collect, addClipping, updateClippings, used, mowTip } from '../src/economy.js';

const make = (type) => createClouds(new THREE.Scene(), [[type, 0, 0, 0, 3, 1.5, 3, 40]]);
/** Removes `count` puffs as though they had been mowed and paid. */
const strip = (puffs, count) => puffs.slice(0, count).forEach((p) => Object.assign(p, { size: 0, wait: 25, paid: true }));
const mowAt = (clouds, p) => clouds.update(new THREE.Vector3(p.x, p.y, p.z), 0.01, 0.1);

test('every variant completes at 90%, pays each remaining puff once and disappears', () => {
  assert.equal(Object.keys(CLOUD_TYPES).length, 7);
  for (const type in CLOUD_TYPES) {
    const clouds = make(type), [c] = clouds.list, total = c.puffs.length;
    const already = Math.ceil(total * 0.9);
    strip(c.puffs, already);
    const result = mowAt(clouds, c.puffs.at(-1));
    assert.equal(result.completed.length, 1, type);
    assert.equal(result.removed.length, total - already, type);
    assert.equal(result.completed[0].owed, total - already);
    assert.ok(result.removed.every((r) => r.type === type));
    assert.equal(removedFraction(c.puffs), 1);
    const again = mowAt(clouds, c.puffs.at(-1));
    assert.equal(again.removed.length + again.completed.length, 0, type);
  }
});
test('nothing completes below 90%', () => {
  const clouds = make('normal'), [c] = clouds.list;
  strip(c.puffs, Math.floor(c.puffs.length * 0.85));
  assert.equal(mowAt(clouds, c.puffs.at(-1)).completed.length, 0);
});
test('a full backpack cannot trigger it, and overflow stays in the world', () => {
  const clouds = make('normal'), [c] = clouds.list, e = createEconomy(3);
  strip(c.puffs, Math.ceil(c.puffs.length * 0.9));
  collect(e, 'normal', 3);
  const p = c.puffs.at(-1);
  assert.equal(clouds.update(mowTip(e, true, new THREE.Vector3(p.x, p.y, p.z)), 0.01).completed.length, 0);
  e.bag.normal = 0;
  const { removed } = mowAt(clouds, p), list = [];
  removed.forEach((r) => addClipping(list, r.type, r, 1500, () => 0.5));
  for (let i = 0; i < 600; i++) updateClippings(list, { x: 0, y: 0, z: 0 }, e, 1 / 60);
  assert.equal(used(e), 3);
  assert.equal(list.reduce((n, x) => n + x.amount, 0), removed.length - 3);
});
test('a finished cloud regrows and can be completed again', () => {
  const clouds = make('frost'), [c] = clouds.list;
  strip(c.puffs, Math.ceil(c.puffs.length * 0.9));
  mowAt(clouds, c.puffs.at(-1));
  for (let i = 0; i < 40; i++) clouds.update(null, 1);
  assert.ok(c.puffs.every((p) => p.size === 1 && !p.paid));
  assert.equal(c.done, false);
});
test('the new cloud shapes keep the same puff count and stay deterministic', () => {
  assert.equal(makePuffs(4, 2, 4, 100, 3).length, 140);
  assert.deepEqual(makePuffs(4, 2, 4, 20, 3), makePuffs(4, 2, 4, 20, 3));
  const puffs = makePuffs(4, 2, 4, 20, 3);
  assert.equal(regrow(puffs, 1), false);
});
