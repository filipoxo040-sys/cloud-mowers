import * as THREE from 'three';

export function createParticles(scene, max = 1200) {
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 1),
    new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xa8bde0, emissiveIntensity: 0.6, transparent: true, opacity: 0.85 }), max);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const dummy = new THREE.Object3D();
  const parts = Array.from({ length: max }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3() }));
  let next = 0;
  const tint = new THREE.Color();
  for (let i = 0; i < max; i++) mesh.setColorAt(i, tint.set('#ffffff'));
  return {
    burst(at, count = 2, color = '#ffffff') {
      for (let i = 0; i < count; i++) {
        const q = parts[next = (next + 1) % max];
        q.life = 1;
        mesh.setColorAt(next, tint.set(color));
        mesh.instanceColor.needsUpdate = true;
        q.p.set(at.x, at.y, at.z);
        q.v.set(Math.random() - 0.5, Math.random() * 0.7, Math.random() - 0.5).multiplyScalar(7);
      }
    },
    update(dt) {
      parts.forEach((q, i) => {
        q.life = Math.max(0, q.life - dt);
        q.v.y -= 6 * dt;
        q.p.addScaledVector(q.v, dt);
        dummy.position.copy(q.p);
        dummy.scale.setScalar(Math.sin(q.life * Math.PI * 0.85) * (0.6 + (i % 5) * 0.25));
        dummy.rotation.set(q.life * 5, q.life * 3, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
