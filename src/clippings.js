import * as THREE from 'three';
import { MATERIALS } from './economy.js';

/** Draws loose clippings as small tufts of three puffs. */
export function createClippingView(scene, max = 1500) {
  const geo = new THREE.IcosahedronGeometry(0.1, 1);
  const mesh = new THREE.InstancedMesh(geo,
    new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x4aa8d8, emissiveIntensity: 0.55 }), max * 3);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.setColorAt(0, new THREE.Color());
  scene.add(mesh);
  const star = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: 0xffe45c }), max);
  star.frustumCulled = false;
  scene.add(star);
  const o = new THREE.Object3D(), color = new THREE.Color();
  const offsets = [[0, 0.04, 0, 1], [0.17, -0.03, 0.03, 0.75], [-0.15, -0.04, -0.05, 0.65]];
  return (list, time) => {
    let n = 0;
    for (const [i, c] of list.slice(0, max).entries()) {
      const spin = time * 1.5 + i;
      for (const [x, y, z, k] of offsets) {
        o.position.set(c.x + 0.6 * (x * Math.cos(spin) - z * Math.sin(spin)), c.y + 0.6 * y + Math.sin(time * 3 + i) * 0.08,
          c.z + 0.6 * (x * Math.sin(spin) + z * Math.cos(spin)));
        o.scale.setScalar(k * (1 + Math.min(c.amount - 1, 4) * 0.12));
        o.updateMatrix();
        mesh.setMatrixAt(n, o.matrix);
        mesh.setColorAt(n++, c.type === 'rainbow' ? color.setHSL((time * 0.2 + i * 0.13 + k) % 1, 0.85, 0.65) : color.set(MATERIALS[c.type].color));
      }
    }
    mesh.count = n;
    star.count = Math.min(list.length, max);
    for (let i = 0; i < star.count; i++) {
      const c = list[i], k = 0.55 + 0.45 * Math.abs(Math.sin(time * 4 + i));
      o.position.set(c.x, c.y + 0.22 + Math.sin(time * 3 + i) * 0.08, c.z);
      o.scale.set(k * 0.6, k, k * 0.6);
      o.rotation.set(0, time * 3, 0);
      o.updateMatrix();
      star.setMatrixAt(i, o.matrix);
    }
    star.instanceMatrix.needsUpdate = true;
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  };
}
