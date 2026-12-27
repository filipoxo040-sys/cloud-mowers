import { computeStats } from './upgrades.js';
// Pure movement and flight logic (no DOM or Three.js, so it is unit-testable).
export const TUNE = {
  walk: 6, sprint: 10, air: 7.5, jump: 7.5, gravity: 18, thrust: 6, descend: 9,
  maxFall: 16, drainIdle: 1 / 24, drainThrust: 1 / 12, recharge: 0.7, killY: -30, height: 1.7,
};

export function createPlayer(spawn = { x: 0, y: 0, z: 8 }) {
  return { ...spawn, vx: 0, vy: 0, vz: 0, grounded: true, meter: 1, checkpoint: { ...spawn } };
}

const approach = (v, target, step) => v + Math.max(-step, Math.min(step, target - v));

/** Advance the player. Returns events such as 'jump', 'land', 'empty', 'respawn'. */
export function launch(p, to) {
  p.launch = { from: { x: p.x, y: p.y, z: p.z }, to, t: 0, seconds: 2.6 };
}

export function stepPlayer(p, input, platforms, dt, stats = computeStats(), winds = [], lowG = []) {
  const events = [];
  for (const k of ['boostCd', 'boostTime', 'bounceCd', 'gliderCd', 'gliderTime']) p[k] = Math.max(0, (p[k] || 0) - dt);
  if (p.launch) { // cannon flight: a fixed arc onto solid ground
    const l = p.launch;
    l.t = Math.min(1, l.t + dt / l.seconds);
    for (const k of ['x', 'z']) p[k] = l.from[k] + (l.to[k] - l.from[k]) * l.t;
    p.y = l.from.y + (l.to.y - l.from.y) * l.t + 14 * 4 * l.t * (1 - l.t);
    p.grounded = false;
    p.ground = null;
    p.vx = p.vy = p.vz = 0;
    if (l.t === 1) {
      p.launch = null;
      p.y = l.to.y;
      events.push('arrive');
    }
    return events;
  }
  const floaty = lowG.some((z) => Math.hypot(p.x - z.x, p.z - z.z) < z.r && p.y >= z.y0 && p.y <= z.y1);
  const slippery = p.grounded && p.ground?.ice;
  const fwd = (input.forward ? 1 : 0) - (input.back ? 1 : 0);
  const side = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const len = Math.hypot(fwd, side) || 1;
  const speed = p.grounded ? (input.shift ? stats.sprint : stats.walk) : stats.air;
  const sin = Math.sin(input.yaw), cos = Math.cos(input.yaw);
  const accel = (slippery ? 9 : p.grounded ? 60 : stats.airAccel) * dt;
  p.vx = approach(p.vx, ((-sin * fwd + cos * side) / len) * speed, accel);
  p.vz = approach(p.vz, ((-cos * fwd - sin * side) / len) * speed, accel);

  if (p.grounded && input.jumpPressed) {
    p.vy = stats.jump;
    p.grounded = false;
    events.push('jump');
  }
  if (stats.boost && input.boostPressed && !p.boostCd && p.meter > 0) {
    p.boostCd = 8;
    p.boostTime = 0.45;
    p.grounded = false;
    events.push('boost');
  }
  if (!p.grounded) {
    const powered = p.meter > 0;
    if (powered && input.space) p.vy = approach(p.vy, TUNE.thrust, 30 * dt);
    else if (powered && input.shift) p.vy = approach(p.vy, -TUNE.descend, 40 * dt);
    else p.vy = Math.max(p.vy - stats.gravity * (floaty ? 0.35 : 1) * dt, -stats.maxFall * (floaty ? 0.4 : 1));
    if (p.boostTime) p.vy = 14;
    if (powered) {
      p.meter = Math.max(0, p.meter - ((input.space ? TUNE.drainThrust : TUNE.drainIdle) / stats.flight) * dt);
      if (p.meter === 0) events.push('empty');
    }
    if (stats.glider && p.meter === 0 && !p.gliderUsed && !p.gliderCd) {
      p.gliderUsed = true;
      p.gliderTime = 4;
      p.gliderCd = 20;
      events.push('glider');
    }
    if (p.gliderTime) p.vy = Math.max(p.vy, -2.5);
    if (stats.bounce && input.onCloud && !input.shift && p.vy < -2 && !p.bounceCd) {
      p.vy = 12;
      p.bounceCd = 2.5;
      events.push('bounce');
    }
  }

  const prevY = p.y;
  p.x += p.vx * dt;
  p.z += p.vz * dt;
  for (const w of winds) {
    if (Math.hypot(p.x - w.x, p.z - w.z) >= w.r) continue;
    const k = p.grounded ? 0.5 : 1;
    p.x += w.fx * k * dt;
    p.z += w.fz * k * dt;
  }
  p.y += p.vy * dt;

  let ground = null;
  for (const s of platforms) {
    const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz);
    if (d >= s.r) continue;
    const bottom = s.y - s.depth;
    if (p.vy <= 0 && prevY >= s.y - 0.001 && p.y <= s.y) ground = s;
    else if (p.grounded && s.y > p.y && s.y - p.y <= 0.65) ground = s; // step up
    else if (p.y < s.y && p.y + TUNE.height > bottom) {
      if (prevY + TUNE.height <= bottom) { // bumped head on the underside
        p.y = bottom - TUNE.height;
        p.vy = Math.min(p.vy, 0);
      } else { // hit the side: push back out
        p.x = s.x + (dx / (d || 1)) * s.r;
        p.z = s.z + (dz / (d || 1)) * s.r;
      }
    }
  }
  p.ground = ground;
  if (ground?.bounce) { // spring pads launch and give back a little flight
    p.y = ground.y;
    p.vy = ground.bounce;
    p.grounded = false;
    p.gliderUsed = false;
    p.meter = Math.min(1, p.meter + 0.35);
    events.push('spring');
  } else if (ground) {
    if (!p.grounded) events.push('land');
    p.y = ground.y;
    p.vy = 0;
    p.grounded = true;
    p.gliderUsed = false;
    p.gliderTime = 0;
    p.meter = Math.min(1, p.meter + TUNE.recharge * dt);
    if (ground.checkpoint) p.checkpoint = { x: ground.x, y: ground.y, z: ground.z + ground.r * 0.4 };
  } else p.grounded = false;

  if (p.y < TUNE.killY) {
    Object.assign(p, p.checkpoint, { vx: 0, vy: 0, vz: 0, meter: 1, grounded: true });
    events.push('respawn');
  }
  return events;
}
