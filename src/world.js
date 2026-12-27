import * as THREE from 'three';
import { surface } from './gfx/textures.js';
import { skyDome } from './gfx/sky.js';
import { fringe, ambient, landmarks } from './gfx/decor.js';
import { bake } from './gfx/bake.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const PLATFORMS = [
  { x: 0, y: 0, z: 0, r: 22, depth: 3, checkpoint: true },
  { x: 2, y: 3, z: -42, r: 10, depth: 2 },
  { x: 34, y: 7, z: -18, r: 8, depth: 2 },
  { x: -36, y: 10, z: -28, r: 9, depth: 2 },
  { x: -8, y: 14, z: -76, r: 12, depth: 2, checkpoint: true },
];
export const BUILDINGS = [
  [-11, -4, 0xfff0cf, 0x2f7fd1, 'Company HQ'],
  [11, -4, 0xffd9c2, 0xd9544d, 'Cloud Depot'],
  [-13, 9, 0xd8f0ff, 0x8a62c9, 'Upgrade Shop'],
];
export const WINDMILL = [15, 11];
export const DEPOT_SPOT = { x: 8.3, z: -1.1, r: 3 };
export const SHOP_SPOT = { x: -8.8, z: 8.7, r: 3 };

let seed = 11;
const rand = (a = 0, b = 1) => a + ((seed = (seed * 16807) % 2147483647) / 2147483647) * (b - a);
const mats = new Map();
const mat = (c) => mats.get(c) || mats.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 })).get(c);
const vertexMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, emissive: 0x2a1c18 });
const time = { value: 0 };

export function add(parent, geo, color, x, y, z) {
  const m = new THREE.Mesh(geo, typeof color === 'object' ? color : mat(color));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

function paint(geo, colorAt) {
  const pos = geo.attributes.position, data = [], c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    colorAt(c, pos.getX(i), pos.getY(i), pos.getZ(i));
    data.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(data, 3));
  return geo;
}
const noise = (x, z) => Math.sin(x * 0.7 + Math.sin(z * 0.45) * 2) * Math.sin(z * 0.6 + Math.sin(x * 0.3) * 2);

/** Flat walkable top with a ragged rim, plus a layered, tapering rock underside. */
const MEADOW = { style: 'meadow', grass: [0x68bd48, 0xa6d957], lip: 0x55a83d, rock: [0x9b6440, 0xb67a4c, 0x8b6a66, 0x736374], boulder: 0x857084 };
export function island(scene, s, theme = MEADOW) {
  const wobble = (a) => 1.02 + 0.03 * Math.sin(a * 7 + s.r) + 0.02 * Math.sin(a * 17);
  const top = new THREE.RingGeometry(0.01, s.r, 72, 14).rotateX(-Math.PI / 2);
  const p = top.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const d = Math.hypot(p.getX(i), p.getZ(i));
    if (d > s.r - 0.05) {
      const k = wobble(Math.atan2(p.getZ(i), p.getX(i)));
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
  }
  paint(top, (c, x, _, z) => c.set(theme.grass[0]).lerp(new THREE.Color(theme.grass[1]), 0.5 + 0.5 * noise(x + s.x, z + s.z)));
  const tile = (geo, u, v) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v); };
  const style = theme.style, detail = surface(style);
  tile(top, s.r / 3, s.r / 3);
  add(scene, top, new THREE.MeshStandardMaterial({ vertexColors: true, map: detail, bumpMap: detail, bumpScale: 1.6,
    roughness: style === 'candy' || style === 'frost' ? 0.55 : 0.95 }), s.x, s.y, s.z);
  fringe(scene, s, style, theme);

  const height = s.depth + s.r * 0.85;
  const body = new THREE.CylinderGeometry(1, 0.06, 1, 72, 9, true);
  const b = body.attributes.position;
  for (let i = 0; i < b.count; i++) {
    const t = 0.5 - b.getY(i); // 0 at the grass, 1 at the tip
    const a = Math.atan2(b.getZ(i), b.getX(i));
    const profile = t < 0.02 ? wobble(a) : t < 0.2 ? 0.93 : Math.max(0.05, 1.12 * (1 - t) ** 0.8);
    const rough = t < 0.02 ? 1 : 1 + 0.12 * Math.sin(a * 9 + t * 23) + 0.08 * Math.sin(a * 23 - t * 41);
    const drip = t > 0.05 && t < 0.18 ? Math.abs(Math.sin(a * 13)) * 0.5 : 0;
    b.setXYZ(i, Math.cos(a) * s.r * profile * rough, -t * height - drip, Math.sin(a) * s.r * profile * rough);
  }
  paint(body, (c, x, y, z) => {
    if (y > -0.9) c.set(theme.lip);
    else c.set(theme.rock[Math.min(3, Math.floor(-y / height * 4.5))]);
    c.offsetHSL(0, 0, noise(x * 2, z * 2 + y * 3) * 0.04);
  });
  tile(body, s.r, 3);
  const stone = surface('rock');
  vertexMat.map = vertexMat.bumpMap = stone;
  vertexMat.bumpScale = 3;
  add(scene, body, vertexMat, s.x, s.y, s.z);
  for (let n = 0; n < 7; n++) {
    const a = rand(0, 6.28), d = s.r * rand(0.3, 1);
    add(scene, new THREE.DodecahedronGeometry(rand(0.4, 1.4)), theme.boulder, s.x + Math.cos(a) * d,
      s.y - height * rand(0.55, 1.1), s.z + Math.sin(a) * d);
  }
}

/** Scatter instances over the islands, leaving buildings and the path clear. */
function scatter(scene, geo, material, perRadius, colors, scale, lift, rim = 0, shadow = false) {
  const spots = [];
  for (const s of PLATFORMS) {
    for (let n = 0; n < s.r * perRadius; n++) {
      const a = rand(0, 6.28), d = (rim ? rand(rim, 0.93) : Math.sqrt(rand(0, 0.92))) * s.r;
      const x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d;
      const blocked = [...BUILDINGS, WINDMILL].some(([bx, bz]) => Math.hypot(x - bx, z - bz) < 4)
        || (s.y === 0 && Math.abs(x) < 1.6 && z < 12 && z > -6);
      if (!blocked) spots.push([x, s.y, z]);
    }
  }
  const mesh = new THREE.InstancedMesh(geo, material, spots.length);
  const o = new THREE.Object3D(), c = new THREE.Color();
  spots.forEach(([x, y, z], i) => {
    const k = rand(...scale);
    o.position.set(x, y + lift * k, z);
    o.scale.setScalar(k);
    o.rotation.y = rand(0, 6.28);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, c.set(colors[i % colors.length]));
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return spots;
}

function radialTexture(inner, outer) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function vegetation(scene) {
  const plain = () => new THREE.MeshStandardMaterial({ roughness: 0.9 });
  const sway = plain();
  sway.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.x += sin(uTime*1.8 + instanceMatrix[3].x + instanceMatrix[3].z) * max(position.y+.2,0.) * .25;');
  };
  scatter(scene, new THREE.ConeGeometry(0.07, 0.4, 3), sway, 120, [0x5cb53f, 0x80cc4a, 0x469a3c, 0x9ad455], [0.6, 1.3], 0.18);
  scatter(scene, new THREE.IcosahedronGeometry(0.11, 1), plain(), 12, [0xffffff, 0xffd84d, 0xff85ad, 0xb892ff], [0.7, 1.2], 0.25); // flowers
  scatter(scene, new THREE.DodecahedronGeometry(0.3), plain(), 1, [0xb9bcc4, 0x9a98a8], [0.6, 1.4], 0.2, 0, true);

  const blob = mergeVertices(new THREE.IcosahedronGeometry(1, 2).deleteAttribute('uv').deleteAttribute('normal'));
  const bp = blob.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < bp.count; i++) {
    v.fromBufferAttribute(bp, i);
    v.multiplyScalar(1 + 0.18 * Math.sin(v.x * 6) * Math.sin(v.y * 6 + 1) * Math.sin(v.z * 6 + 2));
    bp.setXYZ(i, v.x, v.y, v.z);
  }
  blob.computeVertexNormals();
  scatter(scene, blob, plain(), 0.9, [0x3f9e4d, 0x58b04a], [0.5, 0.9], 0.6, 0.72, true); // bushes

  const trees = scatter(scene, new THREE.CylinderGeometry(0.18, 0.3, 2, 7), mat(0x8a5a3b), 0.7, [0xffffff], [1, 1], 1, 0.78, true);
  const leaves = new THREE.InstancedMesh(blob, plain(), trees.length * 3);
  const o = new THREE.Object3D(), c = new THREE.Color();
  trees.forEach(([x, y, z], i) => [[0, 2.5, 0, 1.25], [0.8, 2, 0.3, 0.8], [-0.5, 3.3, -0.2, 0.85]].forEach(([dx, dy, dz, k], j) => {
    o.position.set(x + dx, y + dy, z + dz);
    o.scale.setScalar(k);
    o.updateMatrix();
    leaves.setMatrixAt(i * 3 + j, o.matrix);
    leaves.setColorAt(i * 3 + j, c.set([0x389548, 0x55ab47, 0x2f8a55][i % 3]).offsetHSL(0, 0, j * 0.04));
  }));
  leaves.castShadow = leaves.receiveShadow = true;
  scene.add(leaves);

  // Soft contact shadows under trees.
  const contact = new THREE.MeshBasicMaterial({ map: radialTexture('rgba(10,40,20,.5)', 'rgba(10,40,20,0)'), transparent: true, depthWrite: false });
  const disc = new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2);
  for (const [x, y, z] of trees) add(scene, disc, contact, x, y + 0.02, z).castShadow = false;
  for (const [x, z] of BUILDINGS) add(scene, disc, contact, x, 0.02, z).scale.setScalar(2.6);
}

export function sign(text) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#fff8e0'; g.fillRect(0, 0, 512, 96);
  g.strokeStyle = '#8a5a3b'; g.lineWidth = 12; g.strokeRect(0, 0, 512, 96);
  g.fillStyle = '#17365c'; g.font = 'bold 48px Trebuchet MS'; g.textAlign = 'center';
  g.fillText(text, 256, 65);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.8), new THREE.MeshBasicMaterial({ map: t }));
}

function buildings(scene) {
  for (const [x, z, wall, roof, label] of BUILDINGS) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.lookAt(0, 0, 8);
    add(g, new THREE.BoxGeometry(5.3, 0.5, 4.3), 0x9d99a8, 0, 0.25, 0);
    add(g, new THREE.BoxGeometry(5, 3, 4), wall, 0, 2, 0);
    add(g, new THREE.ConeGeometry(4.3, 2.2, 4), roof, 0, 4.6, 0).rotation.y = Math.PI / 4;
    add(g, new THREE.BoxGeometry(0.6, 1.6, 0.6), 0xb8675a, 1.4, 4.7, -0.6);
    add(g, new THREE.BoxGeometry(1.5, 2.1, 0.15), 0x7a4a32, 0, 1.45, 2.02);
    add(g, new THREE.SphereGeometry(0.09), 0xffd23f, 0.45, 1.4, 2.14);
    for (const wx of [-1.65, 1.65]) {
      add(g, new THREE.BoxGeometry(1.15, 1.15, 0.12), 0xffffff, wx, 1.9, 2.02);
      add(g, new THREE.BoxGeometry(0.9, 0.9, 0.14), 0x6ec6ee, wx, 1.9, 2.03);
      add(g, new THREE.BoxGeometry(0.08, 0.9, 0.16), 0xffffff, wx, 1.9, 2.04);
      add(g, new THREE.BoxGeometry(1.3, 0.25, 0.3), 0x8a5a3b, wx, 1.2, 2.1);
    }
    for (const px of [-2.5, 2.5]) for (const pz of [-2, 2]) add(g, new THREE.BoxGeometry(0.28, 3.1, 0.28), 0x8a5a3b, px, 2, pz);
    add(g, new THREE.BoxGeometry(5.6, 0.22, 4.6), 0xfffaf0, 0, 3.55, 0);
    add(g, new THREE.SphereGeometry(0.3, 16, 10), 0xffc933, 0, 5.85, 0);
    for (let i = 0; i < 6; i++) add(g, new THREE.BoxGeometry(0.36, 0.1, 1), i % 2 ? 0xffffff : roof, -0.9 + i * 0.36, 2.62, 2.5).rotation.x = 0.35;
    for (const lx of [-2.9, 2.9]) {
      add(g, new THREE.CylinderGeometry(0.07, 0.1, 2.2, 8), 0x3b4a5c, lx, 1.1, 2.6);
      add(g, new THREE.SphereGeometry(0.22, 12, 8), 0xfff0a0, lx, 2.35, 2.6);
    }
    for (const [cx, cy, cz] of [[-3.2, 0.4, 0], [-3.2, 1.2, 0], [-3.3, 0.4, 0.9]]) add(g, new THREE.BoxGeometry(0.75, 0.75, 0.75), 0xc8904f, cx, cy, cz);
    for (const fx of [-3.6, 3.6]) for (let k = -2; k <= 1; k++) {
      add(g, new THREE.BoxGeometry(0.14, 0.9, 0.14), 0xfffaf0, fx, 0.45, k);
      add(g, new THREE.BoxGeometry(0.08, 0.12, 1), 0xfffaf0, fx, 0.65, k + 0.5);
    }
    if (label === 'Company HQ') {
      add(g, new THREE.CylinderGeometry(0.9, 1, 5.5, 16), wall, -1.6, 3.2, -2.2);
      add(g, new THREE.ConeGeometry(1.3, 1.8, 16), roof, -1.6, 6.8, -2.2);
      add(g, new THREE.BoxGeometry(1.1, 0.6, 0.06), 0xffc933, -1.05, 8.3, -2.2);
      add(g, new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), 0x3b4a5c, -1.6, 8.1, -2.2);
    }
    if (label === 'Cloud Depot') for (const sx of [-1.2, 1.2]) {
      add(g, new THREE.CylinderGeometry(0.85, 0.85, 4, 20), 0xdfe8f2, sx, 2, -2.9);
      add(g, new THREE.SphereGeometry(0.85, 20, 12), 0xffffff, sx, 4.1, -2.9);
      add(g, new THREE.TorusGeometry(0.88, 0.09, 8, 28), 0xd9544d, sx, 3, -2.9).rotation.x = Math.PI / 2;
    }
    g.userData.static = true;
    const s = sign(label);
    s.position.set(0, 3, 2.3);
    g.add(s);
    scene.add(g);
  }
}

export function buildWorld(scene) {
  const finish = () => bake(scene);
  seed = 11; // the same layout on every visit
  PLATFORMS.forEach((s) => island(scene, s));
  vegetation(scene);
  buildings(scene);
  for (let z = 10; z > -6; z -= 1.3) { // stepping-stone path
    add(scene, new THREE.CylinderGeometry(0.65, 0.7, 0.08, 9), 0xd8cdb8, rand(-0.25, 0.25), 0.02, z);
  }
  for (const s of PLATFORMS.filter((p) => p.checkpoint)) {
    add(scene, new THREE.CylinderGeometry(0.08, 0.1, 4, 8), 0xffffff, s.x + 6, s.y + 2, s.z + 9);
    add(scene, new THREE.BoxGeometry(1.4, 0.8, 0.08), 0xff6b4a, s.x + 6.7, s.y + 3.5, s.z + 9);
  }

  // Glowing selling spot with a spinning coin in front of the Depot.
  const glow = new THREE.MeshStandardMaterial({ color: 0xffc933, emissive: 0xffa800, emissiveIntensity: 0.6, roughness: 0.35 });
  add(scene, new THREE.TorusGeometry(1.5, 0.09, 8, 48), glow, DEPOT_SPOT.x, 0.08, DEPOT_SPOT.z).rotation.x = Math.PI / 2;
  const beacon = new THREE.Group();
  add(beacon, new THREE.CylinderGeometry(0.45, 0.45, 0.1, 28).rotateX(Math.PI / 2), glow, 0, 0, 0);
  add(beacon, new THREE.TorusGeometry(0.3, 0.035, 8, 28), 0xfff3b0, 0, 0, 0.07);
  beacon.position.set(DEPOT_SPOT.x, 3.1, DEPOT_SPOT.z);
  scene.add(beacon);

  const violet = new THREE.MeshStandardMaterial({ color: 0xb38bff, emissive: 0x7a3cff, emissiveIntensity: 0.7 });
  add(scene, new THREE.TorusGeometry(1.5, 0.09, 8, 48), violet, SHOP_SPOT.x, 0.08, SHOP_SPOT.z).rotation.x = Math.PI / 2;
  add(scene, new THREE.OctahedronGeometry(0.35), violet, SHOP_SPOT.x, 3.2, SHOP_SPOT.z);

  const [wx, wz] = WINDMILL;
  add(scene, new THREE.CylinderGeometry(0.8, 1.5, 6, 10), 0xfff4df, wx, 3, wz);
  add(scene, new THREE.ConeGeometry(1.2, 1.4, 10), 0xd9544d, wx, 6.7, wz);
  const rotor = new THREE.Group();
  rotor.position.set(wx - 1.2, 5.6, wz - 0.4);
  rotor.rotation.y = -1.9;
  const blades = new THREE.Group();
  rotor.add(blades);
  scene.add(rotor);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    add(arm, new THREE.BoxGeometry(0.7, 2.6, 0.08), 0xfffaf0, 0.3, 1.8, 0);
    add(arm, new THREE.BoxGeometry(0.12, 3.2, 0.12), 0x8a5a3b, 0, 1.6, 0);
    blades.add(arm);
  }

  // Distant scenery: a cloud sea, cloud banks on the horizon and far islands.
  const puff = new THREE.IcosahedronGeometry(1, 2);
  const far = new THREE.InstancedMesh(puff, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x7897c4, emissiveIntensity: 0.55 }), 420);
  const o = new THREE.Object3D();
  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < far.count; i++) {
    if (i % 5 === 0) { // start a new clump
      const sea = i < 280, a = rand(0, 6.28), d = sea ? rand(0, 250) : rand(210, 280);
      cx = Math.cos(a) * d;
      cy = sea ? rand(-78, -64) : rand(-35, 5);
      cz = Math.sin(a) * d - 25;
    }
    const k = rand(5, 13);
    o.position.set(cx + rand(-14, 14), cy + rand(-2, 3), cz + rand(-10, 10));
    o.scale.set(k, k * 0.7, k);
    o.updateMatrix();
    far.setMatrixAt(i, o.matrix);
  }
  const drift = new THREE.Group();
  drift.add(far);
  scene.add(drift);
  for (const [x, y, z, r] of [[-120, 5, -140, 16], [95, 22, -160, 22], [150, -5, 20, 14], [-150, 25, 40, 18], [40, -12, 150, 20]]) {
    add(scene, new THREE.ConeGeometry(r, r * 1.3, 9), 0x8d6f78, x, y - r * 0.65, z).rotation.x = Math.PI;
    add(scene, new THREE.CylinderGeometry(r * 1.05, r, 2, 9), 0x77b85e, x, y + 1, z);
    add(scene, puff, 0x4f9e58, x, y + 4, z).scale.setScalar(r * 0.25);
  }

  const birds = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const bird = new THREE.Group();
    for (const side of [-1, 1]) {
      add(bird, new THREE.BoxGeometry(0.9, 0.05, 0.3), 0x3d5272, side * 0.45, 0, 0).castShadow = false;
    }
    bird.position.set(45 + i * 3, 30 + (i % 3) * 2, (i % 2) * 5);
    birds.add(bird);
  }
  scene.add(birds);
  landmarks(scene, 'meadows', PLATFORMS);
  ambient(scene, 'meadows');

  const light = atmosphere(scene, { wisps: 0.75, top: 0x17549c, horizon: 0x9ecbf2, fog: 0xc3ddf5, hemi: 0xcfe8ff, ground: 0xc2ad90, sun: 0xffe6bd, light: 1.6, power: 2.6 });
  finish();
  return { update(pos, dt) {
    time.value += dt;
    blades.rotation.z += dt * 0.7;
    beacon.rotation.y += dt * 1.8;
    beacon.position.y = 3.1 + Math.sin(time.value * 2) * 0.15;
    drift.position.x = Math.sin(time.value * 0.03) * 8;
    birds.rotation.y += dt * 0.06;
    birds.children.forEach((b, i) => b.children.forEach((w, j) => { w.rotation.z = Math.sin(time.value * 6 + i) * (j ? 0.4 : -0.4); }));
    light.update(pos);
  } };
}

/** Sky dome, fog and lights with a stable, player-following shadow. */
export function atmosphere(scene, o) {
  const sunDir = new THREE.Vector3(...(o.dir ?? [0.45, 0.75, 0.35])).normalize();
  const sky = skyDome(o, sunDir);
  scene.add(sky);
  scene.fog = new THREE.Fog(o.fog, 80, 340);
  const hemi = new THREE.HemisphereLight(o.hemi, o.ground, o.light);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(o.sun, o.power);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.userData.shadowSun = true;
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 220 });
  Object.assign(sun.shadow, { bias: -0.0004, normalBias: 0.05, radius: 3 });
  scene.add(sun, sun.target);

  // Snapping the shadow camera to whole texels stops shadow edges shimmering.
  const right = new THREE.Vector3(0, 1, 0).cross(sunDir).normalize(), up = sunDir.clone().cross(right);
  const texel = 90 / 2048;
  return { hemi, update(pos) {
    sky.position.copy(pos);
    const snap = (axis) => axis.clone().multiplyScalar(Math.round(pos.dot(axis) / texel) * texel);
    sun.target.position.copy(snap(right).add(snap(up)).add(snap(sunDir)));
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 90);
  } };
}
