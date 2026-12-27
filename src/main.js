import * as THREE from 'three';
import './style.css';
import './ui.css';
import { ECONOMY, createEconomy, collect, addClipping, updateClippings, canMow, mowTip, MATERIALS } from './economy.js';
import { panelAction } from './keys.js';
import { createShopState, computeStats, look } from './upgrades.js';
import { createShop } from './shop.js';
import { createClippingView } from './clippings.js';
import { createPost } from './gfx/post.js';
import { createUI } from './ui.js';
import { createPlayer, stepPlayer, launch, TUNE } from './physics.js';
import { PLATFORMS, BUILDINGS, WINDMILL, SHOP_SPOT, buildWorld } from './world.js';
import { worldById, createProgress, canTravel, movePlatforms, claim } from './worlds.js';
import { createBoosts, boostPower, boostRange, tickBoosts } from './boosts.js';
import { createServices } from './services.js';
import { SHOP_PRICES } from './config.js';
import { buildTheme, portalArch, factory, worker } from './themes.js';
import { createWorldMap } from './worldmap.js';
import meadowsShot from './assets/meadows.jpg';
import candyShot from './assets/candy.jpg';
import stormShot from './assets/storm.jpg';
import sunsetShot from './assets/sunset.jpg';
import frostShot from './assets/frost.jpg';
import spaceShot from './assets/space.jpg';
import { createClouds } from './clouds.js';
import { regrow } from './mowing.js';
import { createParticles } from './effects.js';
import { createMower } from './mower.js';
import { createAudio } from './audio.js';
import { createVehicleSystem } from './vehicles.js';

const $ = (id) => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 600);
camera.rotation.order = 'YXZ';
scene.add(camera);
const post = createPost(renderer, scene, camera);
const resize = () => {
  renderer.setSize(innerWidth, innerHeight);
  post?.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
};
addEventListener('resize', resize);
resize();

// Only the current world is in memory. Cloud cuts and loose clippings are kept as plain data.
const progress = createProgress(), saved = {};
let def, root, world, platforms, obstacles, clouds, clippings, travelling = false, flashes = true;
const particles = createParticles(scene);
const mower = createMower(camera);
const player = createPlayer();
const economy = createEconomy(ECONOMY.capacity);
const drawClippings = createClippingView(scene);
// Expanding ring of light when a cloud is finished.
const pop = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 16), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.BackSide }));
scene.add(pop);
let popTime = 0, cloudTime = 0;
let wasFull = false, time = 0;
const shopState = createShopState(progress.unlocked);
let stats = computeStats(), autoOn = false;
function applyUpgrades() {
  stats = computeStats(shopState.levels);
  Object.assign(economy, { capacity: stats.capacity, pickupRadius: stats.pickup + boostRange(boosts), pull: stats.pull });
  mower.apply(shopState.levels, look(shopState));
  $('full').hidden = canMow(economy);
}
const boosts = createBoosts();
const ui = createUI(economy, {
  extra: createServices(boosts, economy, () => def.factory.recipe, () => SHOP_PRICES[def.id]),
  map: createWorldMap(progress, economy, { meadows: meadowsShot, candy: candyShot, storm: stormShot, sunset: sunsetShot, frost: frostShot, space: spaceShot }, (id) => travel(id)),
  shop: createShop(shopState, economy, () => { applyUpgrades(); ui.update(0); audio?.coins(); }),
  lockMs: () => stats.lockMs,
  onSold: () => { audio?.coins(); $('full').hidden = canMow(economy); ui.update(0); },
  // Closing with a button or Tab goes straight back to the game; Esc shows the pause menu.
  onClose: (resume) => (resume ? lock() : ($('menu').hidden = false)),
});
function lock() {
  // Some browsers refuse an immediate re-lock: fall back to the Resume button.
  const fail = () => { $('menu').hidden = false; };
  renderer.domElement.requestPointerLock()?.catch(fail);
}
function openPanel(name) {
  ui.show(name);
  setPlaying(false);
  document.exitPointerLock();
}
const near = (spot, r = 3) => player.grounded && Math.abs(player.y - spot.y) < 0.8 && Math.hypot(player.x - spot.x, player.z - spot.z) < r;
const atDepot = () => near(def.station);
const atShop = () => def.id === 'meadows' && near({ ...SHOP_SPOT, y: 0 });
const atPortal = () => near(def.portal, 2.5);
const cannonNear = () => def.cannons?.find((c) => near(c, 2.2));
const chestNear = () => def.chests?.find((c) => !progress.opened.has(c.id) && near(c, 2.2));

function unloadWorld() {
  saved[def.id] = { puffs: clouds.list.map((c) => c.puffs), clippings, at: time };
  root.traverse((o) => {
    if (o.userData.vehicle) return;
    o.geometry?.dispose();
    for (const material of [o.material || []].flat()) { material.map?.dispose(); material.dispose(); }
    if (o.isInstancedMesh || o.isLight) o.dispose?.();
  });
  scene.remove(root);
}

function loadWorld(id) {
  def = worldById(id);
  progress.current = id;
  root = new THREE.Group();
  scene.add(root);
  if (id === 'meadows') {
    const meadows = buildWorld(root), swirl = portalArch(root, def.portal, 'World Portal');
    platforms = PLATFORMS;
    obstacles = [...BUILDINGS, WINDMILL, [def.factory.x, def.factory.z]];
    const smoke = factory(root, def.factory);
    worker(root, def.factory.x + 3, 0, def.factory.z, 0x2fbf9b);
    let clock = 0;
    world = { gems: [], prizes: new Map(), update(pos, dt) { meadows.update(pos, dt); swirl.rotation.z += dt * 1.6; smoke(clock += dt); } };
  } else {
    platforms = def.platforms.map((s) => ({ ...s }));
    // Solid buildings: [x, z, ground height].
    obstacles = id === 'candy' ? [[-10.5, -4]] : [];
    if (def.factory) obstacles.push([def.factory.x, def.factory.z, def.factory.y]);
    world = buildTheme(root, def, platforms, progress.opened);
  }
  scene.fog = root.fog;
  post.setWorld(id);
  const old = saved[id];
  // Time spent away counts towards regrowth.
  for (let i = 0; old && i < Math.min(60, time - old.at); i++) old.puffs.forEach((puffs) => regrow(puffs, 1));
  clouds = createClouds(root, def.clouds, old?.puffs);
  clippings = old?.clippings || [];
  applyQuality();
  const start = progress.checkpoints[id] || def.spawn;
  Object.assign(player, createPlayer({ ...start }), { ground: null, gliderUsed: false, gliderTime: 0, boostTime: 0, launch: null });
  yaw = pitch = 0;
  $('world').textContent = def.name.toUpperCase();
}

function travel(id) {
  if (travelling || !canTravel(progress, id)) return;
  travelling = true;
  release();
  audio?.update(false, false);
  $('fade').classList.add('on');
  setTimeout(() => {
    unloadWorld();
    loadWorld(id);
    vehicles.attachWorld(root, id);
    $('fade').classList.remove('on');
    setTimeout(() => { travelling = false; toast(`Welcome to ${def.name}`); }, 350);
  }, 380);
}

/** E on a chest or a return portal. Returns true if it did something. */
function interact() {
  if (vehicles.mounted) { vehicles.exit(player); return true; }
  if (vehicles.interact(player)) return true;
  const chest = chestNear();
  if (chest && claim(progress, chest.id)) {
    world.prizes.get(chest.id).rotation.x = -1.9;
    economy.coins += chest.coins || 0;
    let left = chest.amount || 0;
    left -= collect(economy, chest.type, left);
    for (; left > 0; left--) addClipping(clippings, chest.type, { x: chest.x, y: chest.y + 1.5, z: chest.z });
    audio?.coins();
    toast(chest.coins ? `Treasure: +${chest.coins.toLocaleString('en-US')} Coins` : `Treasure: ${chest.amount} ${chest.type} cloud`);
    return true;
  }
  const gun = cannonNear();
  if (gun) {
    launch(player, gun.to);
    audio?.thunder();
    toast('Fwoomp! Enjoy the flight');
    return true;
  }
  if (def.factory && near(def.factory, 4.2)) { openPanel('works'); return true; }
  if (def.market && near(def.market, 3)) { openPanel('market'); return true; }
  if (def.id !== 'meadows' && atPortal()) { travel('meadows'); return true; }
  return false;
}

const keys = {};
let yaw = 0, pitch = 0, mowing = false, playing = false, audio, mowed = 0, dip = 0, toastTime = 0, stride = 0, frames = 0, fpsTime = 0;
const toast = (text) => { $('toast').textContent = text; toastTime = 3; };
const release = () => { for (const k in keys) keys[k] = false; mowing = false; };

loadWorld('meadows');
const vehicles = createVehicleSystem(scene, camera, economy, progress, clippings, addClipping, toast);
vehicles.attachWorld(root, 'meadows');

/** G switches bloom, cloud halos and sharp shadows off for weaker graphics chips. */
function setQuality(high) {
  renderer.setPixelRatio(high ? Math.min(devicePixelRatio, 1.25) : 1);
  resize();
  applyQuality();
  toast(`Graphics: ${high ? 'High' : 'Performance'}`);
}
function applyQuality() {
  scene.traverse((o) => {
    if (o.userData.halo) o.visible = post.high;
    if (o.userData.shadowSun) {
      o.shadow.mapSize.setScalar(post.high ? 2048 : 1024);
      o.shadow.map?.dispose();
      o.shadow.map = null;
    }
  });
}

function setPlaying(on) {
  playing = on;
  $('menu').hidden = on || !!ui?.open;
  if (!on) { release(); $('play').textContent = 'Resume'; audio?.update(false, false); }
}
$('play').onclick = () => {
  audio ||= createAudio();
  audio.resume();
  $('menu').hidden = true;
  lock();
};
document.addEventListener('pointerlockchange', () => setPlaying(document.pointerLockElement === renderer.domElement));
addEventListener('blur', release);
addEventListener('keydown', (e) => {
  if (travelling) return e.preventDefault();
  if (e.code === 'Digit1' && !e.repeat) {
    document.querySelectorAll('.hotbar-slot').forEach(s => s.classList.toggle('active', s.dataset.slot === 'basic'));
  }
  if (e.code === 'KeyU' && !e.repeat) {
    document.querySelectorAll('.hotbar-slot').forEach(s => s.classList.toggle('active', s.dataset.slot === 'none'));
  }
  if (playing && !ui.open && !player.launch && e.code === 'KeyE' && !e.repeat && interact()) return e.preventDefault();
  if (playing && e.code === 'KeyG' && !e.repeat) setQuality(post.toggle());
  if (playing && e.code === 'KeyL' && !e.repeat) toast(`Lightning flashes ${(flashes = !flashes) ? 'on' : 'off'}`);
  const action = panelAction(e.code, e.repeat, ui.open, atDepot(), atShop(), def.id === 'meadows' && atPortal());
  if (playing && !e.repeat && e.code === 'KeyQ') keys.boostPressed = true;
  if (playing && !e.repeat && e.code === 'KeyR' && stats.auto) autoOn = !autoOn;
  if (!ui.open && !playing) return;
  if (action) {
    e.preventDefault();
    if (action === 'close' || action === 'pause') ui.close(action === 'close');
    else if (action.startsWith('open:')) openPanel(action.slice(5));
    return;
  }
  if (ui.open) return;
  if (e.code === 'KeyF' && !e.repeat) $('fps').hidden = !$('fps').hidden;
  if (e.code === 'Space' || e.code === 'Tab') e.preventDefault();
  if (e.code === 'Space' && !e.repeat) keys.jumpPressed = true;
  keys[e.code] = true;
});
document.querySelectorAll('.hotbar-slot').forEach(slot => slot.onclick = () => {
  document.querySelectorAll('.hotbar-slot').forEach(s => s.classList.toggle('active', s === slot));
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('mousedown', (e) => { if (!playing || travelling || e.button !== 0) return;
  mowing = true;
  if (!canMow(economy)) {
    audio?.full();
    const banner = $('full');
    banner.classList.remove('shake');
    void banner.offsetWidth;
    banner.classList.add('shake');
  }
});
addEventListener('mouseup', (e) => { if (e.button === 0) mowing = false; });
addEventListener('mousemove', (e) => {
  if (!playing) return;
  yaw -= e.movementX * 0.0022;
  pitch = Math.max(-1.5, Math.min(1.5, pitch - e.movementY * 0.0022));
});

const forward = new THREE.Vector3(), tip = new THREE.Vector3();
const clock = new THREE.Timer();
clock.connect(document);

function update(dt) {
  if (travelling) return;
  if (vehicles?.mounted) {
    const info = vehicles.updateMounted(dt, keys, player, platforms, clouds, particles);
    if (info) {
      $('vehicle-hud').hidden = false;
      $('vehicle-hud').innerHTML = `<b>${info.v.name}</b><span>${info.flying ? 'FLIGHT' : 'GROUND'} · ${Math.round(info.speed * 10) / 10} m/s · Blades ${mowing ? 'ON' : 'OFF'}</span><i><em style="width:${100 * info.fuel / info.maxFuel}%"></em></i><span>Fuel ${Math.round(100 * info.fuel / info.maxFuel)}%</span>`;
      if (mowing && canMow(economy) && vehicles.deployed) {
        const yawVehicle = vehicles.deployed.rotation.y;
        const deck = vehicles.deployed.position.clone().add(new THREE.Vector3(-Math.sin(yawVehicle) * 2.4, 0.1, -Math.cos(yawVehicle) * 2.4));
        const cut = clouds.update(mowTip(economy, true, deck), dt, info.v.cutWidth / 2, info.v.cutPower);
        cut.removed.forEach(r => addClipping(clippings, r.type, r));
        cut.completed.forEach(done => { particles.burst(done.at, 80, MATERIALS[done.type].color); });
      }
      ui.update(dt);
      return;
    }
  }
  $('vehicle-hud').hidden = true;
  movePlatforms(platforms, time, player);
  const before = player.checkpoint;
  const events = stepPlayer(player, {
    yaw, forward: keys.KeyW, back: keys.KeyS, left: keys.KeyA, right: keys.KeyD,
    space: keys.Space, jumpPressed: keys.jumpPressed, shift: keys.ShiftLeft || keys.ShiftRight, boostPressed: keys.boostPressed,
    onCloud: stats.bounce && clouds.list.some((c) => c.puffs.some((p) => p.size > 0.5
      && Math.hypot(player.x - c.mesh.position.x - p.x, player.y - c.mesh.position.y - p.y, player.z - c.mesh.position.z - p.z) < p.r)),
  }, platforms, dt, stats, def.winds, def.lowG);
  if (events.includes('arrive')) { mower.land(); toast('Safe landing'); }
  tickBoosts(boosts, dt);
  economy.pickupRadius = stats.pickup + boostRange(boosts);
  if (player.checkpoint.x !== before.x || player.checkpoint.z !== before.z) {
    progress.checkpoints[def.id] = player.checkpoint;
    if (Math.hypot(player.checkpoint.x - before.x, player.checkpoint.z - before.z) > 8) toast('Checkpoint activated');
  }
  if (events.includes('spring')) audio?.pickup();
  for (const g of world.gems) {
    if (!g.visible || Math.hypot(g.position.x - player.x, g.position.y - player.y - 1, g.position.z - player.z) > 1.7) continue;
    g.visible = false;
    if (!claim(progress, g.userData.id)) continue;
    economy.coins += def.gemValue;
    audio?.pickup();
    toast(`+${def.gemValue} Coins`);
  }
  keys.boostPressed = false;
  keys.jumpPressed = false;
  for (const [x, z, y = 0] of player.launch ? [] : obstacles) {
    const dx = player.x - x, dz = player.z - z, d = Math.hypot(dx, dz);
    if (d < 3 && player.y > y - 0.5 && player.y < y + 4.5) { player.x = x + (dx / d) * 3; player.z = z + (dz / d) * 3; }
  }
  if (events.includes('land')) {
    mower.land();
    dip = 0.22;
    const fx = look(shopState).landing;
    if (fx) particles.burst({ x: player.x - Math.sin(yaw) * 1.5, y: player.y + 0.3, z: player.z - Math.cos(yaw) * 1.5 }, 30, fx);
  }
  if (events.includes('glider')) setTimeout(() => toast('Emergency Glider open!'));
  if (events.includes('boost') || events.includes('bounce')) audio?.pickup();
  if (events.includes('empty')) toast('Flight meter empty. You’re falling!');
  if (events.includes('respawn')) toast('Back at your checkpoint');

  dip *= Math.exp(-dt * 8);
  const speed = Math.hypot(player.vx, player.vz);
  if (player.grounded && speed > 1.5) {
    if ((stride += speed * dt) > 2.4) { stride = 0; audio?.step(); }
  }
  const bob = player.grounded ? Math.sin(clock.getElapsed() * 11) * Math.min(speed / 10, 1) * 0.045 : 0;
  camera.position.set(player.x, player.y + TUNE.height + bob - dip, player.z);
  camera.rotation.set(pitch, yaw, 0);
  camera.fov += ((speed > 8 ? 83 : 75) - camera.fov) * Math.min(1, dt * 6);
  camera.updateProjectionMatrix();

  camera.getWorldDirection(forward);
  tip.copy(camera.position).addScaledVector(forward, stats.reach);
  // Auto Mower aims for itself when switched on and the mouse is not held.
  const target = autoOn && !mowing ? clouds.nearest(camera.position, 6) : null;
  if (target) tip.copy(target);
  const bladesOn = (mowing || !!target) && canMow(economy);
  const result = clouds.update(mowTip(economy, mowing || !!target, tip), dt, stats.radius, stats.power * boostPower(boosts) * (target ? 0.6 : 1));
  const trail = look(shopState).trail;
  if (trail && !player.grounded && Math.random() < dt * 14) {
    const side = Math.random() < 0.5 ? -1 : 1;
    particles.burst(camera.localToWorld(new THREE.Vector3(side * 1.3, -0.8, -2)), 1, trail);
  }
  for (const r of result.removed) {
    addClipping(clippings, r.type, r);
    if (stats.bonusEvery && (mowed + 1) % stats.bonusEvery === 0) addClipping(clippings, r.type, r);
    mowed++;
  }
  time += dt;
  const chest = { x: player.x, y: player.y + 1, z: player.z };
  const { got } = updateClippings(clippings, chest, economy, dt);
  if (Object.values(got).some(Boolean)) {
    audio?.pickup();
    particles.burst(tip.clone().lerp(camera.position, 0.55).setY(camera.position.y - 0.7), 1);
    ui.collected(got);
  }
  drawClippings(clippings, time);
  const full = !canMow(economy);
  if (full && !wasFull) audio?.full();
  wasFull = full;
  $('full').hidden = !full;
  $('cross').classList.toggle('full', full);
  ui.update(dt);
  const hint = chestNear() ? ' Open the treasure chest' : atDepot() ? ' Sell your clouds' : atShop() ? ' Open the Upgrade Shop'
    : cannonNear() ? ' Launch from the cannon' : def.factory && near(def.factory, 4.2) ? ' Use the Cloud Factory'
    : def.market && near(def.market, 3) ? ' Visit the Floating Shop' : atPortal() ? (def.id === 'meadows' ? ' Open the World Portal' : ' Return to Cloudy Meadows') : null;
  $('prompt').hidden = !hint;
  if (hint) $('prompt').lastChild.textContent = hint;
  $('ability').textContent = [stats.boost && `Q Air Boost: ${player.boostCd ? `${Math.ceil(player.boostCd)} s` : 'ready'}`,
    stats.auto && `R Auto Mower: ${autoOn ? 'on' : 'off'}`, boosts.fuel > 0 && `Fluff Fuel ${Math.ceil(boosts.fuel)} s`,
    boosts.magnet > 0 && `Magnet ${Math.ceil(boosts.magnet)} s`].filter(Boolean).join('    ');
  $('meter').lastElementChild.textContent = `${Math.round(stats.flight * 100)}%`;
  for (const done of result.completed) {
    const { color } = MATERIALS[done.type];
    particles.burst(done.at, 120, color);
    particles.burst(done.at, 50, '#ffffff');
    pop.position.copy(done.at);
    pop.material.color.set(color);
    popTime = 0.7;
    audio?.coins();
    toast(`Cloud cleared! +${done.owed} Puffs`);
  }
  for (const r of result.completed.length ? result.removed : []) if (r.home && Math.random() < 0.4) particles.burst(r, 2, MATERIALS[r.type].color);
  popTime = Math.max(0, popTime - dt);
  pop.scale.setScalar(1 + (0.7 - popTime) * 14);
  pop.material.opacity = popTime;
  if (result.progress !== null) { cloudTime = 1.2; $('cut').textContent = `Cloud ${Math.floor(result.progress * 100)}%`; }
  $('cut').hidden = (cloudTime -= dt) <= 0 || result.completed.length > 0;
  if (result.completed.length) cloudTime = 0;
  for (const at of result.cut) if (Math.random() < dt * 14) particles.burst(at, 2, MATERIALS[at.type].color);
  if (result.cut.length) particles.burst(tip, Math.round(stats.radius - 0.6));
  particles.update(dt);
  mower.update(dt, bladesOn, player.grounded ? speed : 0, player.vy);
  audio?.update(bladesOn, result.cut.length > 0);
  if (world.update(camera.position, dt, flashes) === 'thunder') audio?.thunder();

  const inRange = clouds.list.some((c) => c.puffs.some((p) => p.size > 0 && Math.hypot(
    c.mesh.position.x + p.x - tip.x, c.mesh.position.y + p.y - tip.y, c.mesh.position.z + p.z - tip.z) < stats.radius + p.r * 0.6));
  $('cross').classList.toggle('near', inRange && canMow(economy));
  $('meter').hidden = player.grounded && player.meter >= 1;
  $('meter').firstElementChild.style.height = `${player.meter * 100}%`;
  $('meter').classList.toggle('low', player.meter < 0.25);
  $('count').textContent = mowed;
  if ((toastTime -= dt) <= 0) $('toast').textContent = '';
}

update(0.001);
renderer.setAnimationLoop(() => {
  clock.update();
  const dt = Math.min(clock.getDelta(), 0.05);
  if (playing) update(dt);
  ui.tick(dt);
  post.render();
  frames++;
  if ((fpsTime += dt) >= 0.5) {
    $('fps').textContent = `${Math.round(frames / fpsTime)} FPS`;
    frames = fpsTime = 0;
  }
});

// Development-only hook used by automated browser checks.
if (import.meta.env.DEV) {
  window.__game = {
    player, economy, shopState, progress, boosts, get clouds() { return clouds; }, get clippings() { return clippings; },
    info: () => ({ ...renderer.info.memory, world: def.id }),
    visit(id) { progress.unlocked.add(id); if (id !== def.id) { unloadWorld(); loadWorld(id); } },
    look: (y, p) => { yaw = y; pitch = p; },
    addCoins: (n) => { economy.coins += n; },
    // Test helper: type any of normal, candy, storm, golden, rainbow, cosmic.
    give: (type, amount = 10) => { const n = collect(economy, type, amount); ui.update(0); $('full').hidden = canMow(economy); return n; },
    start() { renderer.setAnimationLoop(null); setPlaying(true); },
    frame() { ui.update(0.016); ui.tick(1); post.render(); },
    // Runs frames with the given keys held, then draws once (for slow headless browsers).
    step(held, seconds) {
      renderer.setAnimationLoop(null);
      release();
      Object.assign(keys, held);
      keys.jumpPressed = held.Space;
      mowing = !!held.mouse;
      for (let i = 0; i < seconds * 60; i++) update(1 / 60);
      post.render();
      return { y: player.y, z: player.z, meter: player.meter, grounded: player.grounded, mowed, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
    },
  };
}
