import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { CLOUD_TYPES, makePuffs, cutPuffs, regrow, removedFraction, completeCloud, claimPuff, COMPLETE_AT } from './mowing.js';

// [type, x, y, z, radiusX, radiusY, radiusZ, puffs]
const LAYOUT = [
  ['normal', 0, 1.8, -10, 4, 1.4, 3, 80],
  ['normal', 12, 2, 11, 3, 1.3, 3, 55],
  ['normal', 1, 6, -27, 4, 2, 4, 100],
  ['normal', 3, 5, -45, 3, 1.5, 3, 60],
  ['normal', 20, 9, -15, 4, 2, 3, 85],
  ['normal', -22, 11, -18, 4, 2.5, 4, 110],
  ['normal', -36, 12, -31, 3, 1.5, 3, 60],
  ['normal', -10, 18, -55, 7, 3, 5, 220],
];

export function createClouds(scene, layout = LAYOUT, saved = []) {
  // A lumpy puff shared by every cloud.
  const geo = mergeVertices(new THREE.IcosahedronGeometry(1, 3).deleteAttribute('uv').deleteAttribute('normal'));
  const pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    v.multiplyScalar(1 + 0.13 * Math.sin(v.x * 5) * Math.sin(v.y * 5 + 1) * Math.sin(v.z * 5 + 2)
      + 0.05 * Math.sin(v.x * 11 + v.y * 9) * Math.sin(v.z * 10));
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  // Soft rim light gives the edges a fuzzy, back-lit look.
  const material = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x6d86b8, emissiveIntensity: 0.3 });
  // Per-pixel billow detail, sky light from above, shaded bellies and a soft bright rim.
  material.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vW;varying float vUp;\n' + sh.vertexShader.replace('#include <project_vertex>',
      `#include <project_vertex>
      vW = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
      vUp = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal).y;`);
    sh.fragmentShader = 'varying vec3 vW;varying float vUp;\n' + sh.fragmentShader.replace('#include <opaque_fragment>',
      `float billow = sin(vW.x*5.)*sin(vW.y*5.7)*sin(vW.z*5.3) + .5*sin(vW.x*11.+vW.y*9.)*sin(vW.z*12.+vW.y*4.);
      outgoingLight *= (1. + .08 * billow) * mix(.82, 1.04, smoothstep(-.8, .5, vUp));
      outgoingLight += diffuseColor.rgb * .14 * max(vUp, 0.);
      outgoingLight += diffuseColor.rgb * .42 * pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.2);
      #include <opaque_fragment>`);
  };
  // A feathery halo around every puff, sharing the puff's position, size and colour.
  const halo = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `varying vec2 u;varying vec3 c;varying float near;
      void main(){u=uv*2.-1.;c=instanceColor;float s=length(instanceMatrix[0].xyz);
      vec4 mv=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);mv.xy+=position.xy*s*2.9;near=smoothstep(1.,5.,-mv.z);
      gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec2 u;varying vec3 c;varying float near;
      void main(){float r=length(u);float fray=.08*sin(atan(u.y,u.x)*7.+c.r*9.)+.05*sin(u.x*13.)*sin(u.y*11.);
      float a=smoothstep(1.,.42,r+fray)*.34*near;gl_FragColor=vec4(c*1.04,a);
      #include <colorspace_fragment>
      }`,
  });
  const quad = new THREE.PlaneGeometry(1, 1);
  const dummy = new THREE.Object3D();
  const clouds = layout.map(([key, x, y, z, rx, ry, rz, n], i) => {
    const type = CLOUD_TYPES[key];
    const puffs = saved[i] || makePuffs(rx, ry, rz, n, i + 7);
    const tint = material.clone();
    tint.emissive.set(type.glow ?? 0x6d86b8);
    tint.onBeforeCompile = material.onBeforeCompile;
    const mesh = new THREE.InstancedMesh(geo, tint, puffs.length);
    // Shade from lavender-blue underneath to warm white on top.
    const shade = new THREE.Color(), [low, high, accent] = type.shade;
    puffs.forEach((p, j) => {
      shade.set(low).lerp(new THREE.Color(j % 5 === 2 ? accent : high), THREE.MathUtils.clamp(0.55 + p.y / ry, 0, 1));
      if (type.rainbow) shade.setHSL(((p.x / rx) * 0.45 + 1.5 + p.y * 0.04) % 1, 0.9, 0.66);
      mesh.setColorAt(j, shade);
    });
    const soft = new THREE.InstancedMesh(quad, halo, puffs.length);
    soft.instanceMatrix = mesh.instanceMatrix;
    soft.instanceColor = mesh.instanceColor;
    soft.position.set(x, y, z);
    soft.frustumCulled = false;
    soft.userData.halo = true;
    scene.add(soft);
    // Ice crystals and star glints sit on every sixth puff and vanish when it is cut.
    let sparks = null;
    if (type.spark) {
      sparks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(type.spark).multiplyScalar(1.8) }), Math.ceil(puffs.length / 6));
      sparks.position.set(x, y, z);
      scene.add(sparks);
    }
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    scene.add(mesh);
    return { key, type, puffs, mesh, sparks, reach: Math.max(rx, ry, rz) + 3 };
  });

  const refresh = (c) => {
    c.puffs.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      // Cut puffs flatten as they shrink.
      dummy.scale.set(p.r * Math.sqrt(p.size), p.r * p.size * p.size, p.r * Math.sqrt(p.size));
      dummy.rotation.set(i * 1.7, i * 2.3, 0);
      dummy.updateMatrix();
      c.mesh.setMatrixAt(i, dummy.matrix);
      if (c.sparks && i % 6 === 0) {
        const up = p.r * p.size * 1.15;
        dummy.position.set(p.x, p.y + up, p.z);
        dummy.scale.set(p.size * 0.6, p.size * 1.4, p.size * 0.6);
        dummy.updateMatrix();
        c.sparks.setMatrixAt(i / 6, dummy.matrix);
      }
    });
    c.mesh.instanceMatrix.needsUpdate = true;
    if (c.sparks) c.sparks.instanceMatrix.needsUpdate = true;
  };
  clouds.forEach(refresh);

  return {
    list: clouds,
    /** Closest remaining puff within `range` of a world position, or null. */
    nearest(from, range) {
      let best = null;
      for (const c of clouds) for (const p of c.puffs) {
        if (p.size <= 0) continue;
        const x = c.mesh.position.x + p.x, y = c.mesh.position.y + p.y, z = c.mesh.position.z + p.z;
        const d = Math.hypot(x - from.x, y - from.y, z - from.z) - p.r;
        if (d < range) { range = d; best = [x, y, z]; }
      }
      return best && new THREE.Vector3(...best);
    },
    /** `tip` is the world position of the blades, or null when the mower is off. */
    update(tip, dt, radius = 1.6, power = 1) {
      const result = { cut: [], removed: [], completed: [], progress: null };
      for (const c of clouds) {
        let dirty = regrow(c.puffs, dt);
        if (tip && tip.distanceTo(c.mesh.position) < c.reach + radius) {
          const local = tip.clone().sub(c.mesh.position);
          const hit = cutPuffs(c.puffs, local, radius, dt * power, c.type.toughness);
          for (const p of hit) {
            result.cut.push({ type: c.key, x: p.x + c.mesh.position.x, y: p.y + c.mesh.position.y, z: p.z + c.mesh.position.z });
            if (p.size === 0 && claimPuff(p)) result.removed.push({ ...result.cut.at(-1) });
          }
          dirty ||= hit.length > 0;
          if (hit.length && !c.done) {
            const gone = removedFraction(c.puffs);
            result.progress = Math.min(1, gone / COMPLETE_AT);
            if (gone >= COMPLETE_AT) { // finish the cloud and pay every puff still owed
              c.done = true;
              const at = c.mesh.position;
              const owed = completeCloud(c.puffs).map((p) => ({ type: c.key, x: p.x + at.x, y: p.y + at.y, z: p.z + at.z, home: true }));
              result.removed.push(...owed);
              result.completed.push({ type: c.key, at: at.clone(), owed: owed.length });
              dirty = true;
            }
          }
        }
        if (c.done && c.puffs.every((p) => p.size === 1)) c.done = false;
        if (dirty) refresh(c);
      }
      return result;
    },
  };
}
