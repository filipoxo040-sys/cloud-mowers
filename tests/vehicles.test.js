import test from 'node:test';
import assert from 'node:assert/strict';
import { VEHICLES } from '../src/vehicles-config.js';
import { createVehicleState, purchaseVehicle, buyWorkshopUpgrade } from '../src/vehicles.js';

test('all five vehicles are configured and gated differently', () => {
  assert.equal(Object.keys(VEHICLES).length, 5);
  assert.equal(VEHICLES.nebula.gate, 'space');
  assert.ok(VEHICLES.nebula.price > VEHICLES.cloudhopper.price);
});

test('vehicle purchase charges once, respects gates and cannot duplicate', () => {
  const state = createVehicleState();
  const progress = { unlocked: new Set(['meadows']) };
  const economy = { coins: 100_000 };
  assert.equal(purchaseVehicle(state, progress, economy, 'cloudhopper'), true);
  assert.equal(economy.coins, 55_000);
  assert.equal(purchaseVehicle(state, progress, economy, 'cloudhopper'), false);
  assert.equal(economy.coins, 55_000);
  assert.equal(purchaseVehicle(state, progress, economy, 'mowhawk'), false);
});

test('workshop upgrades are charged once and capped', () => {
  const state = createVehicleState();
  state.owned.add('cloudhopper');
  state.upgrades.cloudhopper = { engine: 0, deck: 0, tank: 0, flight: 0, handling: 0 };
  const economy = { coins: 1_000_000 };
  assert.equal(buyWorkshopUpgrade(state, economy, 'cloudhopper', 'engine'), true);
  assert.equal(state.upgrades.cloudhopper.engine, 1);
  assert.equal(economy.coins, 965_000);
  state.upgrades.cloudhopper.engine = 3;
  assert.equal(buyWorkshopUpgrade(state, economy, 'cloudhopper', 'engine'), false);
});
