// Pure cloud logic. Add future variants here and reference them by key in LAYOUT.
export const CLOUD_TYPES = {
  normal: { shade: [0xb4c6ee, 0xfffdf6, 0xeaf3ff], name: 'Normal Cloud', color: 0xffffff, toughness: 1 },
  candy: { shade: [0xd78ae8, 0xffc4e4, 0xbfe6ff], name: 'Candy Cloud', color: 0xff9fd6, glow: 0x9b4f9a, toughness: 1.15 },
  storm: { shade: [0x2f3170, 0x9a9ee0, 0x7258b0], name: 'Storm Cloud', color: 0x7d80c4, glow: 0x25285e, toughness: 1.35 },
  golden: { shade: [0xe0851c, 0xffe27a, 0xfff6c8], name: 'Golden Cloud', color: 0xffd25a, glow: 0x9a6a00, toughness: 1.5, spark: 0xfff3a0 },
  rainbow: { shade: [0xffffff, 0xffffff, 0xffffff], name: 'Rainbow Cloud', color: 0xffffff, glow: 0x555577, toughness: 1.6, rainbow: true },
  frost: { shade: [0x6fb4e8, 0xf4fdff, 0xb8ecff], name: 'Frost Cloud', color: 0xc8f2ff, glow: 0x4f9fc4, toughness: 1.8, spark: 0xffffff },
  cosmic: { shade: [0x4a22b0, 0xc47aff, 0x58c8ff], name: 'Cosmic Cloud', color: 0x9a6bff, glow: 0x4a18a8, toughness: 2, spark: 0x8ff4ff },
};
export const REGROW_DELAY = 25;

export function makePuffs(rx, ry, rz, count, seed = 1) {
  let s = seed;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const big = Math.round(count * 0.4);
  const size = Math.min(rx, ry, rz);
  const lobes = Array.from({ length: 6 }, (_, i) => ({
    x: Math.cos(i * 1.05 + rand()) * rx * 0.62, y: ry * (i % 2 ? 0.55 : 0.05), z: Math.sin(i * 1.05 + rand()) * rz * 0.62 }));
  return Array.from({ length: Math.round(count * 1.4) }, (_, i) => {
    const a = rand() * Math.PI * 2, u = rand() * 2 - 1, q = Math.sqrt(1 - u * u);
    const core = i < big, lobe = !core && i % 4 ? lobes[i % lobes.length] : null;
    const k = core ? Math.cbrt(rand()) * 0.7 : lobe ? size * 0.72 : 0.8 + rand() * 0.25;
    const x = lobe ? lobe.x + Math.cos(a) * q * k : Math.cos(a) * q * k * rx;
    const z = lobe ? lobe.z + Math.sin(a) * q * k : Math.sin(a) * q * k * rz;
    const y = lobe ? lobe.y + u * k * 0.8 : u * k * ry;
    const r = core ? size * (0.38 + rand() * 0.2) : size * (0.14 + rand() * rand() * 0.34);
    return { x, y: y < 0 ? y * 0.55 : y, z, r: Math.max(0.32, r), size: 1, wait: 0 };
  });
}

/** Share of the cloud's material that has been cut away, from 0 to 1. */
export const removedFraction = (puffs) => 1 - puffs.reduce((sum, p) => sum + p.size, 0) / puffs.length;
export const COMPLETE_AT = 0.9;
/** A puff pays once, until it has fully grown back. */
export const claimPuff = (p) => !p.paid && (p.paid = true);
/** Clears what is left and returns the puffs that still owe a reward. */
export function completeCloud(puffs) {
  const owed = puffs.filter((p) => p.size > 0 && claimPuff(p));
  for (const p of puffs) if (p.size > 0) Object.assign(p, { size: 0, wait: REGROW_DELAY });
  return owed;
}

/** Shrinks puffs near `point` (cloud-local). Returns the puffs that were touched. */
export function cutPuffs(puffs, point, radius, dt, toughness = 1) {
  const hit = [];
  for (const p of puffs) {
    if (p.size <= 0) continue;
    if (Math.hypot(p.x - point.x, p.y - point.y, p.z - point.z) > radius + p.r * p.size * 0.6) continue;
    p.size = Math.max(0, p.size - (2.2 / toughness) * dt);
    p.wait = REGROW_DELAY;
    hit.push(p);
  }
  return hit;
}

export function regrow(puffs, dt) {
  let changed = false;
  for (const p of puffs) {
    if (p.size >= 1) continue;
    if (p.wait > 0) p.wait -= dt;
    else { p.size = Math.min(1, p.size + 0.25 * dt); changed = true; if (p.size === 1) p.paid = false; }
  }
  return changed;
}
