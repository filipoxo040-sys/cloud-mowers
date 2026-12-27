import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Mesh } from 'three';

/** Merges still scenery that shares a material into one draw call per 70 m cell. */
export function bake(root) {
  root.updateMatrixWorld(true);
  const found = [];
  const still = (o) => o.isMesh && !o.isInstancedMesh && !o.userData.dynamic;
  for (const child of root.children) {
    if (still(child)) found.push(child);
    else if (child.userData.static) child.traverse((o) => { if (still(o)) found.push(o); });
  }
  const groups = new Map();
  for (const mesh of found) {
    const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    geo.applyMatrix4(mesh.matrixWorld);
    geo.clearGroups();
    const e = mesh.matrixWorld.elements;
    const key = [mesh.material.uuid, mesh.castShadow, Object.keys(geo.attributes).sort(), Math.round(e[12] / 70), Math.round(e[14] / 70)].join();
    if (!groups.has(key)) groups.set(key, { material: mesh.material, cast: mesh.castShadow, parts: [] });
    groups.get(key).parts.push(geo);
    mesh.removeFromParent();
    mesh.geometry.dispose();
  }
  for (const { material, cast, parts } of groups.values()) {
    const merged = new Mesh(mergeGeometries(parts), material);
    merged.castShadow = cast;
    merged.receiveShadow = true;
    root.add(merged);
    parts.forEach((g) => g.dispose());
  }
}
