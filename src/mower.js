import * as THREE from 'three';

export function createMower(camera) {
  const root = new THREE.Group();
  root.scale.setScalar(0.65);
  camera.add(root);
  const part = (geo, color, x, y, z, rx = 0, rz = 0, parent = root) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.12 }));
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    parent.add(m);
    return m;
  };
  for (const s of [-1, 1]) {
    part(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 8), 0x3b4a5c, s * 0.2, 0.01, -0.31, 1.265);
    part(new THREE.CapsuleGeometry(0.06, 0.07, 4, 8), 0xffc93c, s * 0.22, 0.07, -0.12, Math.PI / 2); // glove
    part(new THREE.CapsuleGeometry(0.07, 0.36, 4, 8), 0x2f7fd1, s * 0.28, 0.02, 0.1, 1.82, s * 0.2); // arm
  }
  const deck = part(new THREE.CylinderGeometry(0.3, 0.34, 0.13, 24), 0xe84a3c, 0, -0.06, -0.65);
  part(new THREE.SphereGeometry(0.15, 16, 10), 0xffc93c, 0, 0.02, -0.65);
  part(new THREE.TorusGeometry(0.35, 0.025, 8, 32), 0xdfe8f2, 0, -0.11, -0.65, Math.PI / 2);
  const blade = new THREE.Group();
  blade.position.set(0, -0.13, -0.65);
  root.add(blade);
  part(new THREE.BoxGeometry(0.82, 0.015, 0.08), 0xcfd8e3, 0, 0, 0, 0, 0, blade);
  part(new THREE.BoxGeometry(0.08, 0.015, 0.82), 0xcfd8e3, 0, 0, 0, 0, 0, blade);

  // Trim, engine details, wheels and the activation glow.
  const ring = part(new THREE.TorusGeometry(0.23, 0.014, 8, 40), 0x46e0ff, 0, 0.01, -0.65, Math.PI / 2);
  part(new THREE.BoxGeometry(0.2, 0.09, 0.14), 0x3b4a5c, 0, 0.02, -0.52);
  for (const x of [-0.06, 0, 0.06]) part(new THREE.BoxGeometry(0.025, 0.012, 0.11), 0xdfe8f2, x, 0.07, -0.52);
  part(new THREE.SphereGeometry(0.035, 12, 8), 0xfff6c0, 0, 0.02, -0.98);
  for (const s of [-1, 1]) {
    part(new THREE.CylinderGeometry(0.028, 0.034, 0.18, 10), 0x8b97a8, s * 0.17, 0.05, -0.5, 1.2);
    part(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 16), 0x2b3444, s * 0.36, -0.1, -0.6, 0, Math.PI / 2);
    part(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 12), 0xffc93c, s * 0.36, -0.1, -0.6, 0, Math.PI / 2);
    part(new THREE.TorusGeometry(0.063, 0.016, 8, 16), 0xffffff, s * 0.22, 0.07, -0.02); // cuff
    part(new THREE.CapsuleGeometry(0.03, 0.08, 4, 8), 0x22303f, s * 0.2, 0.075, -0.17, Math.PI / 2); // grip
  }
  const swirl = new THREE.Group();
  swirl.position.set(0, -0.12, -0.65);
  root.add(swirl);
  const air = new THREE.MeshBasicMaterial({ color: 0xc8f4ff, transparent: true, opacity: 0, depthWrite: false });
  for (let i = 0; i < 3; i++) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.43 + i * 0.045, 0.007, 5, 24, 1.5), air);
    arc.rotation.set(Math.PI / 2, 0, i * 2.1);
    swirl.add(arc);
  }
  // Upgrade parts.
  const blade2 = blade.clone();
  blade2.position.y = 0.19;
  blade2.scale.setScalar(0.75);
  const wings = new THREE.Group();
  for (const s of [-1, 1]) part(new THREE.CylinderGeometry(0.13, 0.15, 0.07, 20), 0xffc93c, s * 0.46, -0.08, -0.68, 0, 0, wings);
  root.add(blade2, wings);
  const core = part(new THREE.IcosahedronGeometry(0.07, 0), 0xb06bff, 0, 0.2, -0.65);
  const sleeves = root.children.filter((m) => m.material?.color.getHex() === 0x2f7fd1);
  // Chrome rim, cutting teeth, deck stripes and a motion-blur disc.
  const chrome = (geo, x, y, z, rx = 0) => {
    const m = part(geo, 0xf2f6fb, x, y, z, rx);
    Object.assign(m.material, { metalness: 0.85, roughness: 0.18 });
    return m;
  };
  chrome(new THREE.TorusGeometry(0.33, 0.016, 10, 48), 0, 0.005, -0.65, Math.PI / 2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    part(new THREE.ConeGeometry(0.025, 0.09, 4), 0xcfd8e3, Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4, 0, -Math.PI / 2, blade).rotation.set(0, -a, -Math.PI / 2);
  }
  for (const s of [-1, 1]) {
    chrome(new THREE.SphereGeometry(0.03, 12, 8), s * 0.22, 0.04, -0.8);
    part(new THREE.BoxGeometry(0.035, 0.012, 0.3), 0xfff6e0, s * 0.11, 0.008, -0.73);
  }
  const blur = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.46, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0, depthWrite: false }));
  blur.position.set(0, -0.125, -0.65);
  root.add(blur);
  let levels = {}, spin = 0, power = 0, time = 0, dip = 0;
  blade2.visible = wings.visible = core.visible = false;
  return {
    apply(owned, colors) {
      levels = owned;
      blade2.visible = !!owned.double;
      wings.visible = !!(owned.wide || owned.mega);
      wings.scale.x = owned.mega ? 1.2 : 1;
      core.visible = !!owned.quantum;
      deck.scale.set(owned.mega ? 1.25 : 1, 1, owned.mega ? 1.15 : 1);
      deck.material.color.set(colors.skin);
      for (const m of sleeves) m.material.color.set(colors.outfit);
    },
    land() { dip = 0.14; },
    update(dt, active, speed, vy) {
      time += dt;
      power += ((active ? 1 : 0) - power) * Math.min(1, dt * 9);
      spin += dt * (3 + power * 45);
      dip *= Math.exp(-dt * 7);
      blade.rotation.y = spin;
      blur.material.opacity = power * 0.3;
      blur.material.color.copy(air.color);
      blade2.rotation.y = -spin;
      core.rotation.set(spin * 0.2, spin * 0.3, 0);
      core.material.emissive.set(0x8a3cff).multiplyScalar(0.4 + power);
      swirl.rotation.y = -spin * 0.45;
      air.opacity = power * 0.75;
      if (levels.rainbow) air.color.setHSL((time * 0.4) % 1, 1, 0.65);
      else air.color.set(levels.quantum ? 0xd2a8ff : 0xc8f4ff);
      ring.material.color.copy(air.color);
      ring.material.emissive.copy(air.color).multiplyScalar(0.15 + power * (1.1 + Math.sin(time * 14) * 0.25));
      const bob = Math.sin(time * 10) * Math.min(speed / 10, 1) * 0.018;
      const shake = Math.sin(time * 85) * power * 0.007;
      root.position.set(shake, -0.47 + bob - dip - vy * 0.004 + power * 0.06, -0.45 - power * 0.1);
      root.rotation.x = power * 0.16 + Math.sin(time * 1.7) * 0.008 * (1 - power);
      root.rotation.z = Math.sin(time * 1.3) * 0.006 + Math.sin(time * 5) * Math.min(speed / 10, 1) * 0.015;
    },
  };
}
