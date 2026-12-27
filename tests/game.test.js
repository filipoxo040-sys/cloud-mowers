import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlayer, stepPlayer } from '../src/physics.js';
import { makePuffs, cutPuffs, regrow } from '../src/mowing.js';

const ground = [{ x: 0, y: 0, z: 0, r: 20, depth: 2, checkpoint: true }];
const run = (p, input, seconds, platforms = ground) => {
  const events = [];
  for (let i = 0; i < seconds * 60; i++) {
    events.push(...stepPlayer(p, { yaw: 0, ...input, jumpPressed: i === 0 && input.jumpPressed }, platforms, 1 / 60));
  }
  return events;
};

test('walks forward, sprints faster', () => {
  const a = createPlayer({ x: 0, y: 0, z: 0 }), b = createPlayer({ x: 0, y: 0, z: 0 });
  run(a, { forward: true }, 1);
  run(b, { forward: true, shift: true }, 1);
  assert.ok(a.z < -4 && b.z < a.z - 2);
});
test('flies up with space, drains meter, descends with shift', () => {
  const p = createPlayer();
  run(p, { jumpPressed: true, space: true }, 2);
  assert.ok(p.y > 8 && p.meter < 0.9 && !p.grounded);
  const y = p.y;
  run(p, { shift: true }, 1);
  assert.ok(p.y < y - 2);
});
test('landing recharges the meter', () => {
  const p = createPlayer();
  run(p, { jumpPressed: true, space: true }, 1);
  const events = run(p, {}, 5);
  assert.ok(events.includes('land') && p.grounded && p.meter === 1);
});
test('empty meter removes flight and the player respawns', () => {
  const p = createPlayer({ x: 0, y: 0, z: 0 });
  Object.assign(p, { x: 100, y: 5, grounded: false, meter: 0.01 });
  const events = run(p, { space: true }, 5);
  assert.ok(events.includes('empty') && events.includes('respawn'));
  assert.equal(p.meter, 1);
});
test('mowing shrinks only nearby puffs, which regrow later', () => {
  const puffs = makePuffs(4, 2, 4, 60);
  const hit = cutPuffs(puffs, puffs[0], 1.5, 0.2);
  assert.ok(hit.length > 0 && hit.length < puffs.length && puffs[0].size < 1);
  for (let i = 0; i < 400; i++) regrow(puffs, 0.1);
  assert.ok(puffs.every((p) => p.size === 1));
});
