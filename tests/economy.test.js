import test from 'node:test';
import assert from 'node:assert/strict';
import { MATERIALS, createEconomy, collect, sell, sellAll, used, addClipping, updateClippings } from '../src/economy.js';

const expected = { normal: 10, candy: 15, storm: 20, golden: 30, rainbow: 40, frost: 50, cosmic: 75 };

test('each of the seven variants sells at its multiplier and keeps separate totals', () => {
  assert.equal(Object.keys(MATERIALS).length, 7);
  const e = createEconomy();
  for (const key in expected) collect(e, key, 3);
  for (const [key, price] of Object.entries(expected)) {
    assert.equal(sell(e, key), price * 3);
    assert.equal(e.bag[key], 0);
    assert.equal(e.earned[key], price * 3);
    assert.equal(e.collected[key], 3);
  }
  assert.equal(e.coins, 720);
});
test('sell all pays once; repeating it pays nothing', () => {
  const e = createEconomy();
  for (const key in expected) collect(e, key, 2);
  assert.equal(sellAll(e), 480);
  assert.equal(sellAll(e) + sell(e, 'cosmic') + sell(e, 'nope'), 0);
  assert.equal(e.coins, 480);
  assert.equal(used(e), 0);
});
test('capacity is enforced, bad amounts are ignored', () => {
  const e = createEconomy(10);
  assert.equal(collect(e, 'normal', 7), 7);
  assert.equal(collect(e, 'candy', 7), 3);
  assert.equal(collect(e, 'normal', -5), 0);
  assert.equal(used(e), 10);
});
test('clippings that do not fit stay in the world', () => {
  const e = createEconomy(4), list = [], at = { x: 0, y: 0, z: 0 };
  for (let i = 0; i < 10; i++) addClipping(list, 'normal', at, 1500, () => 0.5);
  let blocked = false;
  for (let i = 0; i < 200; i++) blocked = updateClippings(list, at, e, 1 / 60).blocked || blocked;
  assert.ok(blocked);
  assert.equal(used(e), 4);
  assert.equal(list.reduce((n, c) => n + c.amount, 0), 6);
  sellAll(e);
  for (let i = 0; i < 200; i++) updateClippings(list, at, e, 1 / 60);
  assert.equal(used(e), 4);
  assert.equal(list[0].amount, 2);
});
