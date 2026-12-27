import * as THREE from 'three';
import { VEHICLES, VEHICLE_REFUEL_PRICE, WORKSHOP_PRICES, WORKSHOP_MAX } from './vehicles-config.js';
import { canMow, mowTip } from './economy.js';

const mat = (color, roughness = 0.55, metalness = 0.15) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

export function createVehicleState() {
  return {
    owned: new Set(), selected: null, deployed: null, mounted: false,
    fuel: {}, upgrades: {}, locations: {}, tutorialSeen: false,
  };
}

export function canPurchaseVehicle(state, progress, economy, id) {
  const v = VEHICLES[id];
  return !!v && !state.owned.has(id) && progress.unlocked.has(v.gate) && economy.coins >= v.price;
}

export function purchaseVehicle(state, progress, economy, id) {
  if (!canPurchaseVehicle(state, progress, economy, id)) return false;
  const v = VEHICLES[id];
  economy.coins -= v.price;
  state.owned.add(id);
  state.fuel[id] = v.fuel;
  state.upgrades[id] = { engine: 0, deck: 0, tank: 0, flight: 0, handling: 0 };
  state.selected = id;
  return true;
}

export function buyWorkshopUpgrade(state, economy, id, category) {
  const v = state.upgrades[id]?.[category];
  if (v === undefined || v >= WORKSHOP_MAX[category]) return false;
  const price = WORKSHOP_PRICES[category] * (v + 1);
  if (economy.coins < price) return false;
  economy.coins -= price;
  state.upgrades[id][category]++;
  return true;
}

function box(parent, size, position, material) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  m.position.set(...position);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function createRidingMower(id) {
  const v = VEHICLES[id];
  const g = new THREE.Group();
  g.name = v.name;
  g.userData.id = id;
  const body = mat(v.colors[0], 0.48, 0.25), dark = mat(v.colors[1], 0.7, 0.18), accent = mat(v.colors[2], 0.35, 0.35);
  box(g, [2.8, 0.55, 4.1], [0, 0.85, 0], body);
  box(g, [2.35, 0.42, 1.25], [0, 1.15, -1.25], dark);
  box(g, [1.45, 1.05, 1.25], [0, 1.65, 0.55], dark);
  box(g, [1.15, 0.18, 1.05], [0, 2.28, 0.55], accent);
  box(g, [0.16, 1.25, 0.16], [0, 2.25, 1.35], dark).rotation.x = -0.5;
  const wheelGeo = new THREE.CylinderGeometry(id === 'thundertread' ? 0.72 : 0.58, id === 'thundertread' ? 0.72 : 0.58, 0.42, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  g.userData.wheels = [];
  g.userData.frontWheels = [];
  for (const x of [-1.55, 1.55]) for (const z of [-1.35, 1.45]) {
    const wheel = new THREE.Mesh(wheelGeo, dark);
    wheel.position.set(x, 0.62, z);
    wheel.castShadow = true;
    g.add(wheel);
    g.userData.wheels.push(wheel);
    if (z > 0) g.userData.frontWheels.push(wheel);
  }
  const deckWidth = id === 'frostbite' || id === 'nebula' ? 4.4 : id === 'thundertread' ? 3.8 : 3.2;
  box(g, [deckWidth, 0.25, 1.45], [0, 0.42, 2.25], dark);
  g.userData.blades = [];
  for (const x of [-deckWidth * 0.28, 0, deckWidth * 0.28]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(deckWidth / 5, 0.07, 0.18), accent);
    blade.position.set(x, 0.58, 2.25);
    g.add(blade);
    g.userData.blades.push(blade);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfff1a8, emissive: 0xffd84a, emissiveIntensity: 1 }));
  head.position.set(0, 1.25, 2.1); g.add(head);
  g.userData.lights = [head];
  g.userData.wings = [];
  for (const side of [-1, 1]) {
    const wing = box(g, [1.45, 0.12, 0.7], [side * 1.85, 1.65, -0.15], accent);
    wing.rotation.z = side * -0.12;
    g.userData.wings.push(wing);
  }
  const exhaust = box(g, [0.18, 1.05, 0.18], [1.05, 1.75, -1.45], dark);
  g.userData.exhaust = exhaust;
  if (id === 'nebula') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.09, 10, 32), new THREE.MeshStandardMaterial({ color: 0x54d8ff, emissive: 0x54d8ff, emissiveIntensity: 2 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(0, 1.15, -0.2); g.add(ring);
    g.userData.ring = ring;
  }
  g.userData.flyFans = [];
  for (const side of [-1, 1]) {
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16), dark);
    fan.rotation.z = Math.PI / 2; fan.position.set(side * 1.85, 1.7, -0.15); g.add(fan); g.userData.flyFans.push(fan);
  }
  g.scale.setScalar(id === 'thundertread' ? 1.12 : id === 'nebula' ? 1.05 : 1);
  return g;
}

export function createVehicleSystem(scene, camera, economy, progress, clippings, addClipping, uiToast) {
  const state = createVehicleState();
  let root = null, worldId = 'meadows', deployed = null, yaw = 0, speed = 0, vertical = 0, flying = false;
  let panel = null, stationPrompt = false;
  const ensurePanel = () => {
    if (panel) return panel;
    panel = document.createElement('div');
    panel.id = 'vehicle-panel';
    panel.innerHTML = '<div class="vehicle-sheet"><button id="vehicle-close">Close</button><h2 id="vehicle-title"></h2><div id="vehicle-body"></div></div>';
    document.body.appendChild(panel);
    panel.querySelector('#vehicle-close').onclick = () => { panel.hidden = true; };
    panel.hidden = true;
    return panel;
  };
  const gateText = (id) => `Requires ${VEHICLES[id].gate[0].toUpperCase() + VEHICLES[id].gate.slice(1)} world`;
  const renderDealership = () => {
    const p = ensurePanel(); p.hidden = false; p.querySelector('#vehicle-title').textContent = 'Vehicle Dealership';
    const body = p.querySelector('#vehicle-body');
    body.innerHTML = '<nav class="vehicle-nav"><button data-nav="garage">Vehicle Garage</button><button data-nav="workshop">Vehicle Workshop</button></nav>' + Object.values(VEHICLES).map(v => {
      const owned = state.owned.has(v.id), locked = !progress.unlocked.has(v.gate);
      return `<article class="vehicle-card"><h3>${v.name}</h3><p>${v.description}</p>
        <p>${v.price.toLocaleString()} Coins · ${locked ? gateText(v.id) : 'Available'} · ${owned ? 'Owned' : 'Not owned'}</p>
        <p>Speed ${v.speed} · Accel ${v.acceleration} · Handling ${v.handling} · Cut ${v.cutWidth}</p>
        <p>Fuel ${v.fuel} · Drive drain ${v.groundDrain} · Flight drain ${v.flightDrain}</p>
        ${owned ? `<button data-action="select" data-id="${v.id}">Select</button>` : locked ? '' : economy.coins >= v.price ? `<button data-action="buy" data-id="${v.id}">BUY VEHICLE</button>` : ''}
        ${owned ? `<button data-action="spawn" data-id="${v.id}">Spawn / Deploy</button>` : ''}</article>`;
    }).join('');
    body.querySet = true;
    body.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => b.dataset.nav === 'garage' ? renderGarage() : renderWorkshop());
    body.querySelectorAll('button:not([data-nav])').forEach(b => b.onclick = () => {
      const id = b.dataset.id;
      if (b.dataset.action === 'buy' && purchaseVehicle(state, progress, economy, id)) renderDealership();
      if (b.dataset.action === 'select') { state.selected = id; renderDealership(); }
      if (b.dataset.action === 'spawn') { spawn(id); p.hidden = true; }
    });
  };

  const renderGarage = () => {
    const p = ensurePanel(); p.hidden = false; p.querySelector('#vehicle-title').textContent = 'Vehicle Garage';
    const body = p.querySelector('#vehicle-body');
    body.innerHTML = '<nav class="vehicle-nav"><button data-nav="dealer">Dealership</button><button data-nav="workshop">Workshop</button></nav>' +
      (state.owned.size ? [...state.owned].map(id => {
        const v = VEHICLES[id];
        return `<article class="vehicle-card"><h3>${v.name}</h3><p>Fuel ${Math.round(state.fuel[id] ?? v.fuel)} / ${v.fuel}</p>
          <button data-action="spawn" data-id="${id}">Spawn / Deploy</button><button data-action="retrieve" data-id="${id}">Retrieve</button></article>`;
      }).join('') : '<p>No owned vehicles. Purchase from the dealership.</p>');
    body.querySelector('[data-nav="dealer"]').onclick = renderDealership;
    body.querySelector('[data-nav="workshop"]').onclick = renderWorkshop;
    body.querySelectorAll('[data-action]').forEach(b => b.onclick = () => {
      if (b.dataset.action === 'spawn') { spawn(b.dataset.id); p.hidden = true; }
      if (b.dataset.action === 'retrieve') retrieve();
    });
  };

  const renderWorkshop = () => {
    const p = ensurePanel(); p.hidden = false; p.querySelector('#vehicle-title').textContent = 'Vehicle Workshop';
    const body = p.querySelector('#vehicle-body');
    const id = state.selected || [...state.owned][0];
    if (!id) { body.innerHTML = '<p>Purchase a riding mower to use the workshop.</p>'; return; }
    const v = VEHICLES[id], upgrades = state.upgrades[id];
    body.innerHTML = `<nav class="vehicle-nav"><button data-nav="dealer">Dealership</button><button data-nav="garage">Garage</button></nav><h3>${v.name}</h3>` +
      Object.keys(WORKSHOP_MAX).map(category => {
        const level = upgrades?.[category] ?? 0;
        const price = WORKSHOP_PRICES[category] * (level + 1);
        return `<article class="vehicle-card"><h3>${category.toUpperCase()}</h3><p>Level ${level} / ${WORKSHOP_MAX[category]}</p>
          <button data-category="${category}" ${level >= WORKSHOP_MAX[category] ? 'disabled' : ''}>${level >= WORKSHOP_MAX[category] ? 'MAX' : `${price.toLocaleString()} Coins`}</button></article>`;
      }).join('');
    body.querySelector('[data-nav="dealer"]').onclick = renderDealership;
    body.querySelector('[data-nav="garage"]').onclick = renderGarage;
    body.querySelectorAll('[data-category]').forEach(b => b.onclick = () => {
      if (buyWorkshopUpgrade(state, economy, id, b.dataset.category)) renderWorkshop();
    });
  };

  const addSign = (text, color = 0x2f7fd1) => {
    const group = new THREE.Group();
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.18), mat(0x555555));
    post.position.y = 1.6; group.add(post);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.4, 0.22), mat(color));
    sign.position.set(0, 3.5, 0); group.add(sign);
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 128;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.font = 'bold 52px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(text, 256, 82);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 1.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true }));
    label.position.set(0, 3.5, 0.12); group.add(label);
    return group;
  };

  const attachWorld = (nextRoot, id) => {
    root = nextRoot; worldId = id;
    if (id === 'meadows') {
      const dealer = new THREE.Group();
      const building = box(dealer, [10, 4.5, 6], [0, 2.25, 0], mat(0xcbd8df));
      building.name = 'Vehicle Dealership';
      const doors = box(dealer, [7.2, 3.2, 0.12], [0, 1.8, 3.05], mat(0x3d5261));
      dealer.position.set(21, 0, 18); root.add(dealer);
      const sign = addSign('VEHICLE DEALERSHIP', 0x2f7fd1); sign.position.set(21, 0, 13.5); root.add(sign);
      root.userData.vehicleDealer = dealer;
    }
    const station = new THREE.Group();
    box(station, [2.2, 2.7, 1.2], [0, 1.35, 0], mat(worldId === 'frost' ? 0xbfeeff : 0x58a6d8));
    box(station, [0.16, 2.4, 0.16], [0.85, 1.8, 0], mat(0x222222));
    station.position.set(id === 'meadows' ? 16 : 8, 0, id === 'meadows' ? 18 : -8);
    root.add(station); root.userData.refuelStation = station;
    if (deployed && state.locations[deployed]) {
      deployed.position.copy(state.locations[deployed]);
      root.add(deployed);
    }
  };

  const spawn = (id) => {
    if (!state.owned.has(id) || state.deployed === id) return;
    if (deployed) root?.remove(deployed);
    deployed = createRidingMower(id);
    deployed.traverse(o => { o.userData.vehicle = true; });
    deployed.position.set(worldId === 'meadows' ? 14 : 5, 0.8, worldId === 'meadows' ? 18 : -5);
    root?.add(deployed); state.deployed = id; state.locations[id] = deployed.position.clone();
  };
  const retrieve = () => {
    if (!deployed) return;
    if (state.mounted) state.mounted = false;
    root?.remove(deployed); state.deployed = null;
  };

  const near = (p, q, r) => p && q && Math.hypot(p.x - q.x, p.z - q.z) < r;
  const dealerSpot = () => ({ x: worldId === 'meadows' ? 21 : 999, z: worldId === 'meadows' ? 18 : 999 });
  const stationSpot = () => ({ x: worldId === 'meadows' ? 16 : 8, z: worldId === 'meadows' ? 18 : -8 });
  const interact = (player) => {
    if (near(player, dealerSpot(), 7)) { renderDealership(); return true; }
    if (near(player, stationSpot(), 3.5)) { refuelPanel(); return true; }
    if (deployed && near(player, deployed.position, 3.2)) { enter(player); return true; }
    return false;
  };
  const enter = (player) => {
    if (!deployed || state.mounted) return;
    state.mounted = true; player.vehicleMounted = true;
    uiToast?.('Mounted riding mower');
  };
  const exit = (player) => {
    if (!state.mounted) return;
    state.mounted = false; player.vehicleMounted = false;
    player.x = deployed.position.x + 3; player.z = deployed.position.z + 1; player.y = deployed.position.y;
  };

  const refuelPanel = () => {
    if (!state.deployed) { uiToast?.('Deploy a riding mower first'); return; }
    const p = ensurePanel(); p.hidden = false; p.querySelector('#vehicle-title').textContent = 'Refueling';
    const v = VEHICLES[state.deployed];
    const tank = v.fuel + (state.upgrades[state.deployed]?.tank || 0) * 25;
    const fuel = state.fuel[state.deployed] ?? tank;
    p.querySelector('#vehicle-body').innerHTML = `<p>Fuel ${Math.round(fuel)} / ${tank}</p><p>Cost ${VEHICLE_REFUEL_PRICE} Coins per unit</p><button id="refuel-all">REFUEL</button><button id="refuel-cancel">Cancel</button>`;
    p.querySelector('#refuel-cancel').onclick = () => p.hidden = true;
    p.querySelector('#refuel-all').onclick = () => {
      const amount = Math.ceil(tank - fuel);
      const cost = amount * VEHICLE_REFUEL_PRICE;
      if (amount <= 0 || economy.coins < cost) return;
      economy.coins -= cost; state.fuel[state.deployed] = tank; p.hidden = true; uiToast?.('Vehicle refueled');
    };
  };

  const updateMounted = (dt, keys, player, platforms, clouds, particles) => {
    if (!deployed || !state.mounted) return null;
    const v = VEHICLES[state.deployed];
    const upgrades = state.upgrades[state.deployed] || {};
    const maxFuel = v.fuel + (upgrades.tank || 0) * 25;
    let fuel = state.fuel[state.deployed] ?? maxFuel;
    const throttle = keys.KeyW ? 1 : keys.KeyS ? -0.35 : 0;
    speed += throttle * (v.acceleration + (upgrades.engine || 0) * 1.4) * dt;
    speed *= Math.exp(-dt * (throttle ? 0.45 : 1.25));
    speed = THREE.MathUtils.clamp(speed, -2.5, (v.speed + (upgrades.engine || 0) * 1.2));
    const steer = (keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0);
    yaw += steer * (v.handling + (upgrades.handling || 0) * 0.12) * dt * (0.35 + Math.min(1, Math.abs(speed) / v.speed));
    deployed.rotation.y = yaw;
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    deployed.position.addScaledVector(forward, speed * dt);
    let ground = -Infinity;
    for (const p of platforms || []) {
      if (Math.hypot(deployed.position.x - p.x, deployed.position.z - p.z) < p.r) ground = Math.max(ground, p.y);
    }
    const wantsLift = keys.Space;
    const wantsDescend = keys.ShiftLeft || keys.ShiftRight;
    const powered = wantsLift || wantsDescend;
    flying = wantsLift ? deployed.position.y > ground + 1.2 : flying && deployed.position.y > ground + 1.1;
    if (powered && fuel > 0) {
      const drain = wantsLift ? v.liftDrain : v.flightDrain;
      fuel -= drain * dt;
      vertical += wantsLift ? (10 + (upgrades.flight || 0) * 2) * dt : wantsDescend ? -7 * dt : 0;
    } else {
      vertical += wantsLift ? 0 : -4.5 * dt;
    }
    if (!wantsLift && !wantsDescend && deployed.position.y > ground + 1.1) vertical -= 2.5 * dt;
    vertical *= wantsLift || wantsDescend ? 0.94 : 0.97;
    vertical = THREE.MathUtils.clamp(vertical, -7, 8);
    deployed.position.y += vertical * dt;
    if (deployed.position.y < ground + 0.8) { deployed.position.y = ground + 0.8; vertical = 0; flying = false; }
    fuel = Math.max(0, fuel);
    if (throttle && fuel > 0) fuel -= v.groundDrain * Math.abs(throttle) * dt;
    state.fuel[state.deployed] = fuel;
    state.locations[state.deployed] = deployed.position.clone();
    player.x = deployed.position.x; player.z = deployed.position.z; player.y = deployed.position.y - 0.8;
    for (const wheel of deployed.userData.wheels || []) wheel.rotation.x -= speed * dt * 1.8;
    for (const wheel of deployed.userData.frontWheels || []) wheel.rotation.y = steer * 0.35;
    for (const blade of deployed.userData.blades || []) blade.rotation.y += dt * 18;
    for (const fan of deployed.userData.flyFans || []) fan.rotation.y += dt * (powered ? 28 : 5);
    for (const wing of deployed.userData.wings || []) wing.rotation.z += ((flying ? (wing.position.x < 0 ? 0.55 : -0.55) : (wing.position.x < 0 ? -0.12 : 0.12)) - wing.rotation.z) * dt * 4;
    const desired = deployed.position.clone().addScaledVector(forward, -8).add(new THREE.Vector3(0, 4.2, 0));
    camera.position.lerp(desired, 1 - Math.exp(-dt * 5));
    camera.lookAt(deployed.position.clone().add(new THREE.Vector3(0, 1.2, 0)));
    camera.updateProjectionMatrix();
    return { speed, fuel, maxFuel, flying, powered, v };
  };

  return {
    state,
    attachWorld, spawn, retrieve, interact, enter, exit, renderDealership, refuelPanel,
    updateMounted,
    get mounted() { return state.mounted; },
    get deployed() { return deployed; },
  };
}
