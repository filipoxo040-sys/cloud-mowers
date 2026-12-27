import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { JSDOM } from 'jsdom';
import { createClouds } from '../src/clouds.js';
import { createEconomy, collect, sell, used, canMow, mowTip } from '../src/economy.js';
import { createUI } from '../src/ui.js';
import { panelAction } from '../src/keys.js';

const snapshot = (clouds) => JSON.stringify(clouds.list.map((c) => [c.puffs.map((p) => p.size), [...c.mesh.instanceMatrix.array]]));

test('mowing works, is blocked while full without touching clouds, and resumes after a sale', () => {
  const clouds = createClouds(new THREE.Scene()), e = createEconomy(5);
  const tip = clouds.list[0].mesh.position.clone();
  const mow = () => clouds.update(mowTip(e, true, tip), 0.2);
  assert.ok(mow().cut.length > 0);

  collect(e, 'normal', 5);
  assert.equal(canMow(e), false);
  const before = snapshot(clouds);
  for (let i = 0; i < 20; i++) {
    const result = mow();
    assert.equal(result.cut.length + result.removed.length, 0);
  }
  assert.equal(snapshot(clouds), before);

  sell(e, 'normal');
  assert.ok(mow().cut.length > 0);
});

function setup() {
  const dom = new JSDOM(readFileSync(new URL('../index.html', import.meta.url), 'utf8'));
  globalThis.document = dom.window.document;
  dom.window.Element.prototype.animate = () => ({});
  const economy = createEconomy();
  let sales = 0;
  const ui = createUI(economy, { onSold: () => sales++, onClose: () => {} });
  const $ = (q) => document.querySelector(q);
  return { economy, ui, $, click: (q) => $(q).click(), sales: () => sales };
}
const wait = () => new Promise((r) => setTimeout(r, 800));

test('Sell All and single selling pay once; the notice never replays on reopening', async () => {
  const { economy, ui, $, click, sales } = setup();
  collect(economy, 'normal', 100);
  ui.show('depot');
  const button = $('[data-sell=all]');
  button.click();
  button.click();
  click('[data-sell=all]');
  assert.equal(economy.coins, 1000);
  assert.equal(economy.bag.normal, 0);
  assert.equal($('#sold').textContent, '+1,000 Coins');

  ui.close(true);
  ui.show('depot'); // reopened while the first sale is still animating
  assert.equal($('#sold').textContent, '');
  assert.equal($('#sold').classList.contains('show'), false);
  await wait();
  click('[data-sell=all]');
  click('[data-sell=normal]');
  assert.equal(economy.coins, 1000);
  assert.equal(sales(), 1);
  assert.equal($('#sold').textContent, '');
  assert.ok($('[data-sell=all]').disabled && $('[data-sell=normal]').disabled);

  collect(economy, 'candy', 4); // new material sells normally
  ui.close(true);
  ui.show('depot');
  click('[data-sell=candy]');
  await wait();
  click('[data-sell=candy]');
  assert.equal(economy.coins, 1060);
  assert.equal(used(economy), 0);
  assert.equal(sales(), 2);
  await wait();
});

test('pressing or holding E only opens and closes; it never sells', () => {
  const { economy, ui } = setup();
  collect(economy, 'normal', 10);
  for (let i = 0; i < 20; i++) {
    const action = panelAction('KeyE', i % 3 === 2, ui.open, true);
    if (action === 'open:depot') ui.show('depot');
    if (action === 'close') ui.close(true);
  }
  assert.equal(economy.coins, 0);
  assert.equal(economy.bag.normal, 10);
  assert.equal(panelAction('KeyE', true, null, true), 'ignore');
  assert.equal(panelAction('KeyE', false, null, false), 'ignore');
});
