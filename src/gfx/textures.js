import * as THREE from 'three';

const cache = new Map();
let seed = 5;
const rand = (a = 0, b = 1) => a + ((seed = (seed * 16807) % 2147483647) / 2147483647) * (b - a);

/** Tileable greyscale-plus-accent surface detail, used as both colour and bump map. */
export function surface(style) {
  if (cache.has(style)) return cache.get(style);
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#e4e4e4';
  g.fillRect(0, 0, 256, 256);
  const wrap = (x, y, draw) => { for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) draw(x + dx, y + dy); };
  const dots = (n, size, colors) => {
    for (let i = 0; i < n; i++) {
      const x = rand(0, 256), y = rand(0, 256), r = rand(...size), color = colors[i % colors.length];
      wrap(x, y, (px, py) => { g.fillStyle = color; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); });
    }
  };
  const strokes = (n, len, width, colors, angle) => {
    for (let i = 0; i < n; i++) {
      const x = rand(0, 256), y = rand(0, 256), a = angle(), l = rand(...len);
      wrap(x, y, (px, py) => {
        g.strokeStyle = colors[i % colors.length];
        g.lineWidth = width;
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke();
      });
    }
  };
  dots(260, [4, 16], ['#ffffff22', '#00000012']);
  if (style === 'meadow' || style === 'sunset') strokes(2200, [3, 9], 1.5, ['#ffffff', '#b4b4b4', '#d0d0d0'], () => -1.57 + rand(-0.6, 0.6));
  if (style === 'candy') { dots(500, [1, 2.5], ['#ffffff']); strokes(130, [5, 9], 3, ['#ffffff', '#c9f5ea', '#fff2a8', '#d9c4ff'], () => rand(0, 6.3)); }
  if (style === 'storm' || style === 'rock') { dots(700, [1, 3], ['#8c8c8c', '#f4f4f4']); strokes(80, [10, 40], 2, ['#7a7a7a'], () => rand(0, 6.3)); }
  if (style === 'frost') { dots(900, [0.6, 1.6], ['#ffffff']); strokes(40, [15, 45], 1, ['#bcd8ee'], () => rand(0, 6.3)); }
  if (style === 'space') { dots(350, [1, 2], ['#ffffff']); strokes(45, [20, 60], 2, ['#ffffff'], () => Math.floor(rand(0, 6)) * 1.047); }
  if (style === 'rock') strokes(70, [30, 90], 3, ['#9a9a9a', '#ffffff'], () => rand(-0.08, 0.08));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  cache.set(style, t);
  return t;
}

export function softDot() {
  if (cache.has('dot')) return cache.get('dot');
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, '#ffffffff');
  grad.addColorStop(1, '#ffffff00');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  cache.set('dot', new THREE.CanvasTexture(c));
  return cache.get('dot');
}
