import * as THREE from 'three';
import { softDot } from './textures.js';

const o = new THREE.Object3D(), color = new THREE.Color();
const clock = () => performance.now() / 1000;

/** One instanced draw call for `count` copies placed by the callback. */
function many(parent, geo, material, count, colors, place) {
  const mesh = new THREE.InstancedMesh(geo, material, count);
  for (let i = 0; i < count; i++) {
    o.position.set(0, 0, 0);
    o.rotation.set(0, 0, 0);
    o.scale.setScalar(1);
    place(i, o);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, color.set(colors[i % colors.length]));
  }
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
const jitter = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
const solid = (extra) => new THREE.MeshStandardMaterial({ roughness: 0.75, ...extra });
const lit = (k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k) });

/** Rim ornaments and clinging boulders. They hang below the walkable top, so collision is unchanged. */
export function fringe(parent, s, style, theme) {
  const n = Math.round(s.r * 6);
  const around = (i, out, drop, q) => {
    const a = (i / n) * Math.PI * 2 + jitter(i, 1) * 0.2;
    q.position.set(s.x + Math.cos(a) * s.r * out, s.y - drop, s.z + Math.sin(a) * s.r * out);
    q.rotation.y = -a;
    return a;
  };
  const hang = (len) => new THREE.ConeGeometry(0.22, len, 6).rotateX(Math.PI).translate(0, -len / 2, 0);
  const lump = new THREE.IcosahedronGeometry(0.42, 1);
  const lips = { meadow: [0x5cb043, 0x74c24b, 0x48993a], candy: [0xfff4fa, 0xffd1e8, 0xfff4fa], storm: [0x34575c, 0x40486a],
    sunset: [0xd9a93e, 0xc98a32, 0xe8c65a], frost: [0xffffff, 0xecf7ff], space: [0x8f6cf0, 0x6a52c4] };
  many(parent, lump, solid(), n, lips[style], (i, q) => {
    around(i, 1.0, 0.32 + jitter(i, 2) * 0.12, q);
    q.scale.set(1, 0.6 + jitter(i, 3) * 0.5, 1).multiplyScalar(0.7 + jitter(i, 4) * 0.6);
  });
  const drip = (geo, material, colors, every, depth) => many(parent, geo, material, Math.ceil(n / every), colors, (i, q) => {
    around(i * every + 1, 0.99, depth + jitter(i, 5) * 0.3, q);
    q.scale.set(1, 0.5 + jitter(i, 6) * 1.4, 1);
  });
  if (style === 'meadow' || style === 'sunset') drip(new THREE.CylinderGeometry(0.05, 0.02, 2, 5).translate(0, -1, 0), solid(), [lips[style][2], lips[style][0]], 2, 0.5);
  if (style === 'candy') drip(new THREE.CapsuleGeometry(0.24, 1.1, 3, 8).translate(0, -0.6, 0), solid({ roughness: 0.3 }), [0xfff4fa, 0xfff4fa, 0xff9fcb], 2, 0.35);
  if (style === 'frost') drip(hang(2.4), solid({ roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.82 }), [0xdff4ff, 0xaee0ff], 1, 0.5);
  if (style === 'storm') many(parent, new THREE.ConeGeometry(0.7, 3.4, 5), solid({ flatShading: true }), Math.ceil(n / 2), [0x3b3654, 0x4a4462], (i, q) => {
    around(i * 2, 0.95, 1.8 + jitter(i, 7), q);
    q.rotation.z = -2.5 + jitter(i, 8) * 0.5;
  });
  if (style === 'space') drip(new THREE.OctahedronGeometry(0.35).scale(1, 2.6, 1).translate(0, -0.8, 0), lit(1.6), [0x8ff4ff, 0xb48bff, 0xff8be8], 4, 0.7);
  many(parent, new THREE.DodecahedronGeometry(0.9), solid({ flatShading: true }), Math.round(s.r * 2), theme.rock, (i, q) => {
    around(i * 3, 0.78 + jitter(i, 9) * 0.15, 1.4 + jitter(i, 10) * s.r * 0.35, q);
    q.rotation.set(jitter(i, 11) * 3, jitter(i, 12) * 3, 0);
    q.scale.setScalar(0.6 + jitter(i, 13) * 1.1);
  });
}

/** Weather and motes in a box that follows the camera, animated entirely on the GPU. */
const AMBIENT = {
  meadows: { colors: [0xfff6b0, 0xffffff], n: 220, size: 0.07, v: [0.4, 0.15, 0.2] },
  candy: { colors: [0xff5f9e, 0xffd23f, 0x7fe0d0, 0xb48bff], n: 420, size: 0.11, v: [0.3, -0.5, 0] },
  storm: { colors: [0xa8c4ff], n: 900, size: 0.9, v: [3, -22, 0], rain: true },
  sunset: { colors: [0xffd86a, 0xff9fb0], n: 350, size: 0.1, v: [0.5, 0.2, 0], glow: true },
  frost: { colors: [0xffffff], n: 800, size: 0.075, v: [0.5, -1.6, 0.3] },
  space: { colors: [0x8ff4ff, 0xff8be8, 0xb48bff], n: 300, size: 0.085, v: [0.15, 0.35, 0], glow: true },
};
export function ambient(parent, id) {
  const a = AMBIENT[id], per = a.rain ? 2 : 1;
  const pos = [], cols = [], ends = [];
  for (let i = 0; i < a.n; i++) {
    color.set(a.colors[i % a.colors.length]).multiplyScalar(a.glow ? 2 : 1);
    for (let e = 0; e < per; e++) {
      pos.push(jitter(i, 1) * 44, jitter(i, 2) * 24, jitter(i, 3) * 44);
      cols.push(color.r, color.g, color.b);
      ends.push(e);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('tint', new THREE.Float32BufferAttribute(cols, 3));
  geo.setAttribute('end', new THREE.Float32BufferAttribute(ends, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: a.glow ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { time: { value: 0 }, v: { value: new THREE.Vector3(...a.v) }, size: { value: a.size } },
    vertexShader: `attribute vec3 tint;attribute float end;uniform float time,size;uniform vec3 v;varying vec3 c;
      void main(){vec3 box=vec3(44.,24.,44.);vec3 p=mod(position+v*time-cameraPosition+box*.5,box)+cameraPosition-box*.5;
      p.y+=end*${a.rain ? 'size' : '0.'};p.x-=end*${a.rain ? 'size*.13' : '0.'};c=tint;
      vec4 mv=viewMatrix*vec4(p,1.);gl_PointSize=size*600./-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec3 c;void main(){float a=${a.rain ? '.38' : 'smoothstep(.5,.15,length(gl_PointCoord-.5))'};
      gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
      }`,
  });
  const points = a.rain ? new THREE.LineSegments(geo, material) : new THREE.Points(geo, material);
  points.frustumCulled = false;
  points.onBeforeRender = () => { material.uniforms.time.value = clock(); };
  parent.add(points);
}

/** A flowing ribbon of water, syrup, chocolate or energy. */
export function fall(parent, x, y, z, width, height, tint) {
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { time: { value: 0 }, tint: { value: new THREE.Color(tint) } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float time;uniform vec3 tint;varying vec2 u;
      void main(){float f=sin(u.x*23.+sin(u.y*9.+time*3.))*sin(u.y*38.+time*9.+u.x*11.);
      float a=smoothstep(0.,.18,u.x)*smoothstep(1.,.82,u.x)*smoothstep(0.,.5,u.y);
      gl_FragColor=vec4(tint+smoothstep(.45,1.,f)*.45,a*.88);
      #include <colorspace_fragment>
      }`,
  });
  const geo = new THREE.PlaneGeometry(width, height).translate(0, -height / 2, 0);
  for (const turn of [0, Math.PI / 2]) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.rotation.y = turn;
    m.userData.dynamic = true;
    m.onBeforeRender = () => { material.uniforms.time.value = clock(); };
    parent.add(m);
  }
}

function rainbow(parent, x, y, z, r) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.07, 12, 80, Math.PI), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;void main(){float h=abs(u.y*2.-1.);
      vec3 c=clamp(abs(mod(h*5.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);gl_FragColor=vec4(c,.32*smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x));
      #include <colorspace_fragment>
      }`,
  }));
  m.position.set(x, y, z);
  m.userData.dynamic = true;
  parent.add(m);
}

function mist(parent, platforms, tint, opacity) {
  const material = new THREE.SpriteMaterial({ map: softDot(), color: tint, transparent: true, opacity, depthWrite: false });
  platforms.filter((s) => s.r > 5).forEach((s, i) => {
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Sprite(material);
      m.position.set(s.x + Math.cos(k * 2.1 + i) * s.r, s.y - s.r * 0.7 - k, s.z + Math.sin(k * 2.1 + i) * s.r);
      m.scale.set(s.r * 2.2, s.r * 0.9, 1);
      parent.add(m);
    }
  });
}

/** Large silhouettes that give each world its own skyline. */
export function landmarks(parent, id, platforms) {
  const big = platforms.filter((s) => !s.kind && s.r > 5);
  const rimSpot = (i, per, out, q) => {
    const s = big[Math.floor(i / per) % big.length], a = (i % per) * (6.28 / per) + 0.9 + Math.floor(i / per);
    q.position.set(s.x + Math.cos(a) * s.r * out, s.y, s.z + Math.sin(a) * s.r * out);
  };
  const clusters = (material, colors, per) => many(parent, new THREE.ConeGeometry(0.45, 3, 6).translate(0, 1.5, 0), material,
    big.length * per * 5, colors, (i, q) => {
      rimSpot(Math.floor(i / 5), per, 0.93, q);
      q.position.x += (jitter(i, 1) - 0.5) * 1.4;
      q.position.z += (jitter(i, 2) - 0.5) * 1.4;
      q.rotation.set((jitter(i, 3) - 0.5) * 0.9, 0, (jitter(i, 4) - 0.5) * 0.9);
      q.scale.setScalar(0.35 + jitter(i, 5) * 0.75);
    });
  if (id === 'candy') {
    // Swirled lollipop trees: stacked rings in alternating colours.
    many(parent, new THREE.TorusGeometry(1, 0.22, 8, 32), solid({ roughness: 0.25 }), big.length * 3 * 4, [0xff4f93, 0xffffff, 0x6fe0cf, 0xffffff], (i, q) => {
      rimSpot(Math.floor(i / 4), 3, 0.9, q);
      q.position.y += 4.6;
      q.scale.setScalar(1.3 - (i % 4) * 0.3);
    });
    many(parent, new THREE.CylinderGeometry(0.16, 0.16, 4.6, 8), solid(), big.length * 3, [0xffffff], (i, q) => { rimSpot(i, 3, 0.9, q); q.position.y += 2.3; });
    for (const [x, y, z] of [[13, 1, -20], [-18, 8, -46]]) fall(parent, x, y, z, 3, 20, 0x8a4a2a);
  }
  if (id === 'storm') {
    clusters(lit(1.5), [0x7a8cff, 0x6af2ff], 3);
    mist(parent, big, 0x8a86c8, 0.22);
  }
  if (id === 'sunset') {
    rainbow(parent, -5, 2, -115, 55);
    many(parent, new THREE.CylinderGeometry(0.55, 0.7, 6, 12), solid(), 8, [0xf2d3a4], (i, q) => {
      const a = i * 0.785 + 0.4;
      q.position.set(Math.cos(a) * 11, 9, -58 + Math.sin(a) * 11);
    });
    many(parent, new THREE.BoxGeometry(1.8, 0.6, 1.8), solid(), 8, [0xffcf5a], (i, q) => {
      const a = i * 0.785 + 0.4;
      q.position.set(Math.cos(a) * 11, 12.3, -58 + Math.sin(a) * 11);
    });
  }
  if (id === 'frost') {
    clusters(solid({ roughness: 0.05, metalness: 0.45, emissive: 0x1d5a80 }), [0xbfefff, 0x8fd4ff, 0xe8fbff], 3);
    mist(parent, big, 0xffffff, 0.35);
  }
  if (id === 'space') {
    clusters(lit(1.5), [0x8ff4ff, 0xb48bff, 0xff8be8], 3);
    mist(parent, big, 0x9a4fe0, 0.2);
    many(parent, new THREE.DodecahedronGeometry(1.2), solid({ flatShading: true }), 130, [0x4b3a8a, 0x35286a, 0x6a52c4], (i, q) => {
      const a = i * 2.4, d = 75 + jitter(i, 1) * 45;
      q.position.set(Math.cos(a) * d, 8 + Math.sin(a * 0.5) * 18 + jitter(i, 2) * 8, -40 + Math.sin(a) * d);
      q.rotation.set(a, a * 2, 0);
      q.scale.setScalar(0.4 + jitter(i, 3) * 2);
    });
  }
  if (id === 'meadows') fall(parent, 2, 2.4, -32.3, 3, 16, 0x6fc8f4);
}
