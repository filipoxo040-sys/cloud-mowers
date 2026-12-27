import * as THREE from 'three';
import { add, island, sign, atmosphere } from './world.js';
import { ambient, fall, landmarks } from './gfx/decor.js';
import { bake } from './gfx/bake.js';
import { surface } from './gfx/textures.js';

const glows = new Map(); // shared so that glowing scenery can be merged
const glow = (color, k = 0.7) => {
  const key = `${color},${k}`;
  if (!glows.has(key)) glows.set(key, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k * 1.9, roughness: 0.3 }));
  return glows.get(key);
};

export function portalArch(root, at, label) {
  const g = new THREE.Group();
  g.position.set(at.x, at.y, at.z);
  add(g, new THREE.CylinderGeometry(1.9, 2.1, 0.12, 32), 0x9d99a8, 0, 0.06, 0);
  add(g, new THREE.TorusGeometry(1.5, 0.22, 12, 40), 0xf4eefe, 0, 1.75, 0);
  const swirl = add(g, new THREE.TorusKnotGeometry(0.7, 0.16, 90, 8, 2, 5), glow(0x58e1ff), 0, 1.75, 0);
  swirl.scale.z = 0.15;
  const s = sign(label);
  s.position.set(0, 3.9, 0);
  s.scale.setScalar(0.7);
  g.add(s);
  swirl.userData.dynamic = true;
  add(g, new THREE.TorusGeometry(1.85, 0.08, 8, 48), glow(0x58e1ff), 0, 1.75, 0);
  root.add(g);
  return swirl;
}

function station(root, at) {
  const x = at.x + 1.5, z = at.z - 3;
  add(root, new THREE.BoxGeometry(3.4, 1.1, 1.2), 0xfff0cf, x, at.y + 0.55, z);
  for (const dx of [-1.6, 1.6]) add(root, new THREE.CylinderGeometry(0.1, 0.1, 2.8, 8), 0x8a5a3b, x + dx, at.y + 1.4, z);
  for (let i = 0; i < 7; i++) add(root, new THREE.BoxGeometry(0.55, 0.18, 1.8), i % 2 ? 0xffffff : 0xd9544d, x - 1.65 + i * 0.55, at.y + 2.85, z);
  const s = sign('Cloud Station');
  s.position.set(x, at.y + 3.4, z + 0.95);
  s.scale.setScalar(0.7);
  root.add(s);
  add(root, new THREE.TorusGeometry(1.5, 0.09, 8, 40), glow(0xffc933), at.x, at.y + 0.08, at.z).rotation.x = Math.PI / 2;
}

export function worker(root, x, y, z, color) {
  const g = new THREE.Group();
  g.userData.static = true;
  g.position.set(x, y, z);
  add(g, new THREE.CapsuleGeometry(0.4, 0.7, 4, 12), color, 0, 0.85, 0);
  add(g, new THREE.SphereGeometry(0.34, 16, 12), 0xf2bd94, 0, 1.75, 0);
  add(g, new THREE.CylinderGeometry(0.3, 0.38, 0.2, 16), 0xffc933, 0, 2.05, 0);
  for (const dx of [-0.11, 0.11]) add(g, new THREE.SphereGeometry(0.045), 0x17365c, dx, 1.8, 0.31);
  root.add(g);
}

export function factory(root, at) {
  add(root, new THREE.BoxGeometry(3.6, 2.4, 3), 0xbfc9dc, at.x, at.y + 1.2, at.z);
  add(root, new THREE.BoxGeometry(3.8, 0.3, 3.2), 0x3b6fb0, at.x, at.y + 2.5, at.z);
  for (const dx of [-1, 0.9]) add(root, new THREE.CylinderGeometry(0.3, 0.4, 2, 12), 0xd9544d, at.x + dx, at.y + 3.4, at.z);
  add(root, new THREE.TorusGeometry(0.7, 0.18, 8, 24), 0xffc933, at.x, at.y + 1.3, at.z + 1.6);
  const s = sign('Cloud Factory');
  s.position.set(at.x, at.y + 2.2, at.z + 1.66);
  s.scale.setScalar(0.65);
  root.add(s);
  const smoke = [0, 1, 2, 3].map(() => add(root, new THREE.IcosahedronGeometry(0.45, 1), 0xffffff, at.x + 0.9, at.y + 5, at.z));
  smoke.forEach((m) => { m.userData.dynamic = true; });
  return (time) => smoke.forEach((m, i) => {
    const k = (time * 0.35 + i / 4) % 1;
    m.position.set(at.x + 0.9 + k * 1.2, at.y + 4.5 + k * 3, at.z);
    m.scale.setScalar(0.4 + k);
  });
}

function floatingShop(root, at) {
  add(root, new THREE.BoxGeometry(2.6, 1, 1), 0xfff0cf, at.x, at.y + 0.5, at.z - 2);
  for (let i = 0; i < 5; i++) add(root, new THREE.BoxGeometry(0.6, 0.15, 1.6), i % 2 ? 0xffffff : 0x8a62c9, at.x - 1.2 + i * 0.6, at.y + 2.6, at.z - 2);
  for (const [dx, c] of [[-1.6, 0xff5f9e], [1.6, 0x58c8ff]]) {
    add(root, new THREE.CylinderGeometry(0.02, 0.02, 3, 4), 0xffffff, at.x + dx, at.y + 2.3, at.z - 2);
    add(root, new THREE.SphereGeometry(0.9, 20, 14), c, at.x + dx, at.y + 4.4, at.z - 2);
  }
  const s = sign('Floating Shop');
  s.position.set(at.x, at.y + 3.1, at.z - 1.15);
  s.scale.setScalar(0.65);
  root.add(s);
}

function cannon(root, c) {
  const g = new THREE.Group();
  g.position.set(c.x, c.y, c.z);
  g.rotation.y = Math.atan2(c.to.x - c.x, c.to.z - c.z);
  g.userData.static = true;
  add(g, new THREE.CylinderGeometry(0.8, 1, 0.5, 20), 0x8a5a3b, 0, 0.25, 0);
  add(g, new THREE.CylinderGeometry(0.55, 0.75, 2.4, 20), 0x3b4a5c, 0, 1.2, 0.5).rotation.x = 0.8;
  add(g, new THREE.TorusGeometry(0.56, 0.12, 8, 24), 0xffc933, 0, 2.03, 1.36).rotation.x = -0.77;
  root.add(g);
}

/** Waterwheel-style windmill; returns its animation. */
function windmill(root, x, y, z) {
  add(root, new THREE.CylinderGeometry(0.6, 1.2, 5, 10), 0xfff4df, x, y + 2.5, z);
  const blades = new THREE.Group();
  blades.position.set(x, y + 4.6, z + 1);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    add(arm, new THREE.BoxGeometry(0.6, 2.4, 0.08), 0xffd9a0, 0.25, 1.6, 0);
    blades.add(arm);
  }
  root.add(blades);
  return (time) => { blades.rotation.z = time * 0.8; };
}

function ring(root, color, radius, tube, x, y, z) {
  return add(root, new THREE.TorusGeometry(radius, tube, 10, 64), glow(color, 0.55), x, y, z);
}

/** Landmarks and scenery for Sunset Heights, Frost Cloud and Space Nimbus. */
function sunsetDecor(root, platforms) {
  platforms.filter((s) => !s.kind && s.r > 5).forEach((s, i) => {
    for (let n = 0; n < 6; n++) {
      const a = n * 1.05 + i + 0.5, x = s.x + Math.cos(a) * s.r * 0.86, z = s.z + Math.sin(a) * s.r * 0.86;
      add(root, new THREE.CylinderGeometry(0.15, 0.3, 3, 7), 0x6e4536, x, s.y + 1.5, z);
      for (let k = 0; k < 3; k++) add(root, new THREE.ConeGeometry(1.4 - k * 0.3, 1.2, 9), [0xd9622f, 0xe8953a, 0xc94a55][(n + i) % 3], x, s.y + 2.8 + k * 0.7, z);
    }
  });
  ring(root, 0xffc44d, 7, 0.6, 0, 9, -68); // sun arch
  for (const x of [-7, 7]) add(root, new THREE.CylinderGeometry(0.3, 0.9, 8, 4), 0xc98a5a, 44 + x, 16, -54);
  return [windmill(root, -52, 16, -72)];
}

function frostDecor(root, platforms) {
  platforms.filter((s) => !s.kind).forEach((s, i) => {
    for (let n = 0; n < 6; n++) {
      const a = n * 1.05 + i + 0.3, x = s.x + Math.cos(a) * s.r * 0.86, z = s.z + Math.sin(a) * s.r * 0.86;
      if (n % 3) {
        for (let k = 0; k < 3; k++) add(root, new THREE.ConeGeometry(1.2 - k * 0.28, 1.3, 8), k ? 0xe8f6ff : 0x5f8f9e, x, s.y + 0.9 + k * 0.75, z);
      } else add(root, new THREE.OctahedronGeometry(0.8), glow(0x9fe8ff, 0.3), x, s.y + 1, z).scale.y = 2;
    }
  });
  for (let n = 0; n < 7; n++) { // crystal spire
    add(root, new THREE.ConeGeometry(0.9, 4 + (n % 3) * 3, 5), glow(0x8fdcff, 0.35), -9 + Math.cos(n) * 1.6, 20 + (n % 3) * 1.5, -78 + Math.sin(n) * 1.6);
  }
  const frozen = new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.75, roughness: 0.15 });
  for (const [x, y, z] of [[10.5, 3, -35], [39, 9, -46], [-40, 12, -52]]) { // frozen waterfalls
    for (let n = 0; n < 5; n++) add(root, new THREE.ConeGeometry(0.5, 7 + (n % 3) * 3, 7), frozen, x, y - 4 - (n % 3) * 1.5, z - 2 + n).rotation.x = Math.PI;
  }
  return [];
}

function spaceDecor(root, platforms, def) {
  platforms.filter((s) => !s.kind && s.r > 5).forEach((s, i) => {
    for (let n = 0; n < 6; n++) {
      const a = n * 1.05 + i + 0.4, x = s.x + Math.cos(a) * s.r * 0.86, z = s.z + Math.sin(a) * s.r * 0.86;
      add(root, new THREE.OctahedronGeometry(0.55), glow([0x8ff4ff, 0xff8be8, 0xb48bff][n % 3], 0.8), x, s.y + 1.1, z).scale.y = 2.2;
    }
  });
  const stars = new THREE.BufferGeometry(), points = [];
  for (let i = 0; i < 1200; i++) {
    const a = i * 2.39996, h = 1 - (i / 1200) * 1.6, q = Math.sqrt(1 - h * h);
    points.push(Math.cos(a) * q * 420, h * 420, Math.sin(a) * q * 420);
  }
  stars.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const sky = new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xffffff, size: 1.8, fog: false }));
  root.add(sky);
  for (const [x, y, z, c] of [[-150, 60, -220, 0x9b3fd0], [170, 90, -180, 0x2f6fd8], [40, 130, -260, 0xd83f8a]]) {
    for (let n = 0; n < 6; n++) { // nebula puffs
      const m = add(root, new THREE.SphereGeometry(22 + n * 5, 20, 14), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.09, depthWrite: false, fog: false }),
        x + n * 14 - 35, y + Math.sin(n * 2) * 14, z);
      m.castShadow = false;
    }
  }
  const basic = (c) => new THREE.MeshLambertMaterial({ color: c, fog: false });
  add(root, new THREE.SphereGeometry(20, 40, 28), basic(0xe89a5f), 90, 55, -190);
  add(root, new THREE.TorusGeometry(31, 2.4, 3, 80), basic(0xf2d8a0), 90, 55, -190).rotation.x = 1.25;
  add(root, new THREE.SphereGeometry(3, 24, 16, 0, 6.3, 0, 1.57), 0xd8d0f0, 6, 34.4, -97); // observatory
  add(root, new THREE.CylinderGeometry(3, 3, 1.4, 24), 0x8f86c0, 6, 34.7, -97);
  for (const z of def.lowG) for (let h = 0; h < 4; h++) ring(root, 0x6af2ff, z.r * 0.7, 0.05, z.x, Math.max(0, z.y0) + h * 8 + 1, z.z).rotation.x = Math.PI / 2;
  ring(root, 0xff8be8, 4, 0.25, -32, 29, -66);
  return [(time, pos) => sky.position.copy(pos)];
}

const LOOKS = {
  candy: { decor: (r, p) => { candyDecor(r, p); return []; }, tuft: [0xffffff, 0xffd23f, 0x7fe0d0, 0xb48bff, 0xff5f9e], sea: [0xffd6ee, 0xf3c2ff, 0xffe9f6], ship: 0xff8fc7, fall: 0xff9fd0, gem: 0xff5f9e, worker: 0x8a4fc4 },
  storm: { decor: (r, p) => { stormDecor(r, p); return []; }, tuft: [0x5f9e96, 0x7a6fb0, 0x3f7f7a], sea: [0x3b3868, 0x4d4880], ship: 0x7c5ca8, fall: 0x8fb4ff, gem: 0x6af2ff, worker: 0xffb13f },
  sunset: { decor: sunsetDecor, tuft: [0xd9a23a, 0xc97a35, 0xe8c65a], sea: [0xffc49a, 0xf59aa0, 0xffdcb0], ship: 0xe85a4a, fall: 0xffc87a, gem: 0xffd23f, worker: 0x2f9f8f },
  frost: { decor: frostDecor, tuft: [0xffffff, 0xcdeaff], sea: [0xffffff, 0xd8ecfb], ship: 0x6ab8e8, fall: 0xdff6ff, gem: 0x8ff4ff, worker: 0xd9544d },
  space: { decor: spaceDecor, tuft: [0x8ff4ff, 0xb48bff, 0xff8be8], sea: [0x2a1a5a, 0x3a2070], ship: 0x58e1ff, fall: 0x8ff4ff, gem: 0xff8be8, worker: 0xc8c8e8 },
};

/** Ground cover on every island and a soft cloud sea far below, all instanced. */
function scenery(root, platforms, look) {
  const o = new THREE.Object3D(), c = new THREE.Color();
  const fill = (geo, material, count, place, colors) => {
    const mesh = new THREE.InstancedMesh(geo, material, count);
    for (let i = 0; i < count; i++) {
      o.rotation.set(0, i * 2.4, 0);
      place(i);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, c.set(colors[i % colors.length]));
    }
    mesh.receiveShadow = true;
    root.add(mesh);
  };
  const land = platforms.filter((s) => !s.kind);
  fill(new THREE.ConeGeometry(0.09, 0.42, 3), new THREE.MeshStandardMaterial(), 900, (i) => {
    const s = land[i % land.length], a = i * 2.4, d = Math.sqrt((i * 0.618) % 1) * s.r * 0.92;
    o.position.set(s.x + Math.cos(a) * d, s.y + 0.18, s.z + Math.sin(a) * d);
    o.scale.setScalar(0.7 + ((i * 7) % 5) / 6);
  }, look.tuft);
  const sea = new THREE.MeshLambertMaterial({ emissive: look.sea[0], emissiveIntensity: 0.3 });
  fill(new THREE.IcosahedronGeometry(1, 2), sea, 560, (i) => {
    const clump = Math.floor(i / 7), d = 25 + ((clump * 53) % 230), k = 3.5 + ((i * 11) % 6);
    o.position.set(Math.cos(clump * 2.4) * d + Math.sin(i * 3.7) * 6, -62 - ((clump * 13) % 14) + (i % 7 === 0 ? 5 : (i * 5) % 4),
      Math.sin(clump * 2.4) * d - 30 + Math.cos(i * 5.1) * 5);
    o.scale.setScalar(k);
  }, look.sea);
}

function candyDecor(root, platforms) {
  const colors = [0xff5f9e, 0x7fe0d0, 0xffd23f, 0xb48bff];
  platforms.filter((s) => !s.kind).forEach((s, i) => {
    for (let n = 0; n < 5; n++) {
      const a = n * 1.26 + i, x = s.x + Math.cos(a) * s.r * 0.84, z = s.z + Math.sin(a) * s.r * 0.84;
      add(root, new THREE.CylinderGeometry(0.12, 0.12, 2.4, 8), 0xffffff, x, s.y + 1.2, z);
      const top = add(root, new THREE.SphereGeometry(0.9, 20, 14), colors[(n + i) % 4], x, s.y + 3, z);
      top.scale.z = 0.35;
      top.rotation.y = -a;
      add(root, new THREE.TorusGeometry(0.5, 0.09, 8, 24), 0xffffff, x, s.y + 3, z).rotation.y = -a;
      add(root, new THREE.SphereGeometry(0.55, 14, 8, 0, 6.3, 0, 1.57), colors[(n + 2) % 4], x * 0.94 + s.x * 0.06, s.y, z * 0.94 + s.z * 0.06);
    }
  });
  // Gingerbread shop and a layer-cake landmark.
  add(root, new THREE.BoxGeometry(4, 2.6, 3), 0xc07a45, -10.5, 1.3, -4);
  add(root, new THREE.ConeGeometry(3.4, 1.8, 4), 0xfff3f8, -10.5, 3.5, -4).rotation.y = Math.PI / 4;
  [[3, 0xffb3d1], [2.2, 0xfff0cf], [1.4, 0xa8e8dc]].forEach(([r, c], i) =>
    add(root, new THREE.CylinderGeometry(r, r, 1.4, 28), c, -3, 20.7 + i * 1.4, -74));
  add(root, new THREE.SphereGeometry(0.7), 0xe8455a, -3, 25.2, -74);
}

function stormDecor(root, platforms) {
  platforms.filter((s) => !s.kind).forEach((s, i) => {
    for (let n = 0; n < 4; n++) {
      const a = n * 1.57 + i, x = s.x + Math.cos(a) * s.r * 0.85, z = s.z + Math.sin(a) * s.r * 0.85;
      if (n % 2) {
        add(root, new THREE.CylinderGeometry(0.08, 0.28, 2.8, 6), 0x2b2436, x, s.y + 1.4, z).rotation.z = 0.18;
        for (const d of [-1, 1]) add(root, new THREE.CylinderGeometry(0.03, 0.09, 1.3, 5), 0x2b2436, x + d * 0.5 - 0.2, s.y + 2.3, z).rotation.z = -d * 0.9;
      } else {
        add(root, new THREE.ConeGeometry(0.7, 2.6 + n, 5), 0x4d476e, x, s.y + 1.2, z);
        add(root, new THREE.OctahedronGeometry(0.4), glow(0x7a8cff), x + 0.8, s.y + 0.4, z);
      }
    }
  });
  add(root, new THREE.CylinderGeometry(0.3, 1.2, 9, 8), 0x8d86ad, -4, 20.5, -88);
  add(root, new THREE.SphereGeometry(0.8), glow(0xfff06a, 1.2), -4, 25.6, -88);
}

export function buildTheme(root, def, platforms, opened) {
  const sky = atmosphere(root, def.sky);
  const moving = [];
  for (const s of platforms) {
    if (s.kind === 'ice') {
      add(root, new THREE.CylinderGeometry(s.r, s.r, 0.1, 40), new THREE.MeshStandardMaterial({ color: 0x8fdcff, roughness: 0.04, metalness: 0.75, map: surface('frost'), envMapIntensity: 1.6 }), s.x, s.y - 0.03, s.z);
      add(root, new THREE.TorusGeometry(s.r, 0.08, 6, 48), 0xffffff, s.x, s.y + 0.02, s.z).rotation.x = Math.PI / 2;
    } else if (s.kind === 'bridge') {
      add(root, new THREE.CylinderGeometry(s.r, s.r, s.depth, 20), s.ice ? 0x9fdcff : [0xff5f9e, 0xffb13f, 0xffe45c, 0x6fdc8c, 0x6ac4ff][Math.round(-s.z) % 5], s.x, s.y - s.depth / 2, s.z);
    } else if (s.kind === 'pad') {
      add(root, new THREE.CylinderGeometry(s.r, s.r, 0.3, 24), 0xfff3f8, s.x, s.y - 0.13, s.z);
      add(root, new THREE.TorusGeometry(s.r * 0.65, 0.16, 10, 32), glow(0xff3f8e), s.x, s.y + 0.05, s.z).rotation.x = Math.PI / 2;
    } else if (s.kind === 'mover') {
      const g = new THREE.Group();
      island(g, { ...s, x: 0, y: 0, z: 0 }, def.theme);
      add(g, new THREE.TorusGeometry(s.r * 0.8, 0.1, 8, 32), glow(0x58e1ff), 0, 0.05, 0).rotation.x = Math.PI / 2;
      g.position.set(s.x, s.y, s.z);
      root.add(g);
      moving.push([g, s]);
    } else {
      island(root, s, def.theme);
      if (s.checkpoint) {
        add(root, new THREE.CylinderGeometry(0.08, 0.1, 4, 8), 0xffffff, s.x + s.r * 0.3, s.y + 2, s.z + s.r * 0.45);
        add(root, new THREE.BoxGeometry(1.4, 0.8, 0.08), glow(0xff6b4a, 0.3), s.x + s.r * 0.3 + 0.7, s.y + 3.5, s.z + s.r * 0.45);
      }
    }
  }
  const storm = def.id === 'storm', look = LOOKS[def.id];
  const animations = look.decor(root, platforms, def);
  scenery(root, platforms, look);
  if (def.factory) animations.push(factory(root, def.factory));
  if (def.market) floatingShop(root, def.market);
  def.cannons?.forEach((c) => cannon(root, c));
  station(root, def.station);
  const swirl = portalArch(root, def.portal, 'Home Portal');
  worker(root, def.station.x + 1.5, def.station.y, def.station.z - 4.2, look.worker);

  // Airship, drifting beside the route.
  const ship = new THREE.Group();
  add(ship, new THREE.SphereGeometry(3, 24, 16), look.ship, 0, 0, 0).scale.x = 2;
  add(ship, new THREE.BoxGeometry(3.4, 1, 1.4), 0x8a5a3b, 0, -3.3, 0);
  for (const d of [-1, 1]) add(ship, new THREE.BoxGeometry(1.6, 2.2, 0.15), 0xffd23f, -6, d * 1.4, 0).rotation.z = d * 0.5;
  ship.position.set(48, 22, -55);
  root.add(ship);

  // Chests and collectibles.
  const prizes = new Map();
  for (const c of def.chests) {
    add(root, new THREE.BoxGeometry(1.3, 0.8, 0.9), 0x9a6234, c.x, c.y + 0.4, c.z);
    const lid = new THREE.Group();
    add(lid, new THREE.BoxGeometry(1.4, 0.3, 1), 0xffc933, 0, 0.15, 0.5);
    lid.position.set(c.x, c.y + 0.8, c.z - 0.5);
    lid.rotation.x = opened.has(c.id) ? -1.9 : 0;
    root.add(lid);
    prizes.set(c.id, lid);
  }
  const gems = def.gems.map(([x, y, z], i) => {
    const m = add(root, def.id === 'candy' ? new THREE.SphereGeometry(0.4, 16, 10) : new THREE.OctahedronGeometry(0.45), glow(look.gem), x, y, z);
    m.userData.id = `${def.id}-g${i}`;
    m.userData.dynamic = true;
    m.visible = !opened.has(m.userData.id);
    return m;
  });

  // Falling cloud-water (syrup in Candy Sky) off the highest island.
  const top = platforms.filter((s) => !s.kind).reduce((a, b) => (b.y > a.y ? b : a));
  if (def.id !== 'frost') fall(root, top.x + top.r * 1.08, top.y - 0.2, top.z, 3.4, 24, look.fall);

  // Wind streaks show where each current blows.
  const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.04, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: 0.5 }), Math.max(1, def.winds.length * 30));
  streaks.count = def.winds.length * 30;
  streaks.frustumCulled = false;
  root.add(streaks);

  const bolt = new THREE.Group(), white = new THREE.MeshBasicMaterial({ color: 0xf4f0ff, fog: false });
  for (let i = 0; i < 9; i++) bolt.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 7, 0.5), white));
  bolt.visible = false;
  root.add(bolt);

  landmarks(root, def.id, platforms);
  ambient(root, def.id);
  bake(root);

  const o = new THREE.Object3D();
  let time = 0, next = 4, flash = 0;
  return {
    prizes, gems,
    /** Returns 'thunder' on a lightning strike. */
    update(pos, dt, flashes) {
      time += dt;
      let event = null;
      sky.update(pos);
      animations.forEach((run) => run(time, pos));
      swirl.rotation.z += dt * 1.6;
      ship.position.y = 22 + Math.sin(time * 0.6);
      for (const [g, s] of moving) g.position.x = s.x;
      gems.forEach((g, i) => { g.rotation.y = time * 2; g.position.y = def.gems[i][1] + Math.sin(time * 2 + i) * 0.2; });
      for (let i = 0; i < streaks.count; i++) {
        const w = def.winds[Math.floor(i / 30)];
        const travel = ((time * 0.5 + i * 0.137) % 1) * 2 - 1, across = Math.sin(i * 12.9) * 0.8;
        const ux = Math.sign(w.fx), uz = Math.sign(w.fz);
        o.position.set(w.x + (ux * travel - uz * across) * w.r * 0.7, 3 + ((i * 7) % 12), w.z + (uz * travel + ux * across) * w.r * 0.7);
        o.rotation.set(0, uz ? Math.PI / 2 : 0, 0);
        o.scale.setScalar(1 - Math.abs(travel));
        o.updateMatrix();
        streaks.setMatrixAt(i, o.matrix);
      }
      streaks.instanceMatrix.needsUpdate = true;
      if (storm && (next -= dt) <= 0) {
        next = 6 + Math.random() * 7;
        flash = 0.35;
        const a = Math.random() * 6.28;
        bolt.children.forEach((m, i) => {
          m.position.set(Math.cos(a) * 110 + Math.sin(i * 9 + a * 5) * 3, 55 - i * 6, Math.sin(a) * 110 - 40);
          m.rotation.z = Math.sin(i * 5 + a) * 0.6;
        });
        event = 'thunder';
      }
      flash = Math.max(0, flash - dt);
      bolt.visible = flash > 0.15;
      sky.hemi.intensity = def.sky.light + (flashes ? flash * 6 : 0);
      return event;
    },
  };
}
