import { UPGRADES, COSMETICS, nextPrice, isLocked, buy, toggleEquip, gateOf, look, DEFAULT_LOOK } from './upgrades.js';

const TABS = ['mowers', 'flight', 'backpack', 'player', 'cosmetics'];
import { worldById } from './worlds.js';

const fmt = (n) => n.toLocaleString('en-US');
const GLYPHS = {
  mowers: '<circle cx="24" cy="24" r="13"/><path d="M6 24h36M24 6v36"/>',
  flight: '<path d="M6 30C10 12 26 8 42 10c-3 8-8 10-13 11 4 1 6 1 8 0-4 9-13 13-31 9z"/>',
  backpack: '<path d="M16 14c0-10 16-10 16 0"/><rect x="10" y="14" width="28" height="28" rx="9"/><path d="M16 28h16v8H16z"/>',
  player: '<circle cx="24" cy="12" r="7"/><path d="M12 42l6-20h12l6 20M24 22v10"/>',
};
// One drawing per upgrade.
const OWN = {
  basic: '<circle cx="24" cy="30" r="12"/><path d="M24 18V6h10"/>',
  turbo: '<path d="M28 4L12 27h11l-3 17 17-25H26z"/>',
  wide: '<path d="M4 24h40M12 16l-8 8 8 8M36 16l8 8-8 8"/>',
  double: '<circle cx="17" cy="24" r="12"/><circle cx="31" cy="24" r="12"/>',
  mega: '<circle cx="24" cy="24" r="19"/><circle cx="24" cy="24" r="8"/>',
  auto: '<path d="M38 18a16 16 0 1 0 2 10M40 6v13H27"/>',
  quantum: '<ellipse cx="24" cy="24" rx="20" ry="8"/><ellipse cx="24" cy="24" rx="8" ry="20"/>',
  rainbow: '<path d="M6 36a18 18 0 0 1 36 0M13 36a11 11 0 0 1 22 0"/>',
  boots: '<path d="M14 6h14v22l14 6v8H14z"/>',
  feather: '<path d="M10 40C8 18 24 6 40 8c2 16-12 30-30 28M8 42L30 18"/>',
  boost: '<path d="M24 4l14 18h-8v20H18V22h-8z"/>',
  battery: '<rect x="10" y="10" width="28" height="34" rx="6"/><path d="M19 10V4h10v6M24 20v14M17 27h14"/>',
  bounce: '<path d="M6 40h36M10 32q14-44 28 0"/>',
  glider: '<path d="M4 20Q24 2 44 20L24 26zM4 20l20 22 20-22"/>',
  collector: '<path d="M10 8v16a14 14 0 0 0 28 0V8h-9v16a5 5 0 0 1-10 0V8z"/>',
  compressor: '<path d="M8 8h32M8 40h32M24 10v10M17 15l7 7 7-7M24 38V28M17 33l7-7 7 7"/>',
  golden: '<path d="M24 4l6 13 14 2-10 10 3 15-13-8-13 8 3-15L4 19l14-2z"/>',
  speed: '<path d="M10 14l12 10-12 10M26 14l12 10-12 10"/>',
  jump: '<path d="M10 26l14-12 14 12M10 40l14-12 14 12"/>',
  range: '<circle cx="24" cy="24" r="4"/><path d="M14 14a14 14 0 0 0 0 20M34 14a14 14 0 0 1 0 20"/>',
  interact: '<circle cx="24" cy="26" r="17"/><path d="M24 26V16M18 4h12"/>',
};
const icon = (id, cat, hue) => `<svg class="glyph" viewBox="0 0 48 48" style="background:hsl(${hue} 80% 88%)" aria-hidden="true">${OWN[id] || GLYPHS[cat]}</svg>`;

/** Front view of the worker showing equipment and cosmetics. */
function preview(colors, levels) {
  const wing = levels.super ? '#ffd23f' : levels.wings ? '#8fd4ff' : '#e8f4ff';
  const span = 1 + 0.15 * (levels.wings || 0) + (levels.super ? 0.35 : 0);
  const pack = levels.golden ? '#ffc933' : colors.pack, w = levels.qstore ? 100 : levels.large ? 90 : levels.small ? 78 : 68;
  return `<svg viewBox="0 0 200 230" role="img" aria-label="Equipment preview">
    ${[1, -1].map((s) => `<path transform="translate(100 105) scale(${s * span} ${span})" fill="${wing}" stroke="#17365c" stroke-width="2" d="M20 0C45-45 75-40 82-35C70-20 62-18 52-14C62-12 68-12 72-16C62 8 40 14 20 14Z"/>`).join('')}
    <rect x="${100 - w / 2}" y="82" width="${w}" height="70" rx="18" fill="${pack}" stroke="#17365c" stroke-width="3"/>
    <rect x="72" y="92" width="56" height="70" rx="20" fill="${colors.outfit}"/><circle cx="100" cy="62" r="28" fill="#f2bd94"/>
    <circle cx="90" cy="64" r="3"/><circle cx="110" cy="64" r="3"/><path d="M90 74q10 8 20 0" fill="none" stroke="#17365c" stroke-width="2"/>
    <path d="M70 52a30 26 0 0 1 60 0h14v8H70z" fill="${colors.hat}" stroke="#17365c" stroke-width="2"/>
    ${[78, 106].map((x) => `<rect x="${x}" y="155" width="16" height="32" fill="${colors.outfit}"/><rect x="${x - 3}" y="184" width="22" height="13" rx="6" fill="${levels.boots ? '#46e0ff' : '#44506a'}"/>`).join('')}
    <ellipse cx="160" cy="190" rx="${levels.mega ? 36 : levels.wide ? 30 : 24}" ry="12" fill="${colors.skin}" stroke="#17365c" stroke-width="2"/>
    <path d="M128 130L156 182" stroke="#44506a" stroke-width="5"/>
    ${levels.feather ? '<path d="M38 150q18-24 24-4-8 18-24 4z" fill="#fff" stroke="#17365c"/>' : ''}
    ${colors.trail ? [0, 1, 2, 3].map((i) => `<circle cx="${30 - i * 5}" cy="${165 + i * 14}" r="${8 - i}" fill="${colors.trail}"/>`).join('') : ''}
    ${colors.landing ? `<ellipse cx="100" cy="205" rx="66" ry="11" fill="none" stroke="${colors.landing}" stroke-width="6" stroke-dasharray="14 8"/>` : ''}
  </svg>`;
}

export function createShop(state, economy, onChange) {
  let tab = 'mowers', trying = null;

  function card(item, i) {
    const gate = gateOf(state, item);
    const price = nextPrice(state, item), locked = isLocked(state, item) || !!gate, level = state.levels[item.id] || 0;
    const cosmetic = !!item.slot, owned = cosmetic && state.owned[item.id], worn = state.equipped[item.slot] === item.id;
    const max = item.prices?.length;
    let status = cosmetic ? (worn ? 'Equipped' : owned ? 'Owned' : item.slot)
      : max === 0 ? 'Owned' : price === null ? 'Owned (max)' : max > 1 ? `Level ${level} of ${max}, next: ${level + 1}` : 'Not owned';
    if (isLocked(state, item)) status = `Needs ${UPGRADES.find((x) => x.id === item.requires).name}`;
    if (gate) status = `${status.startsWith('Needs') ? `${status}. ` : ''}Unlock ${worldById(gate).name}`;
    let action = '';
    if (price !== null) {
      const short = price - economy.coins;
      action = `<button data-buy="${item.id}" ${locked || short > 0 ? 'disabled' : ''}><i class="coin"></i>${fmt(price)}</button>
        <small>${locked ? 'Locked' : short > 0 ? `${fmt(short)} more Coins needed` : 'You can afford this'}</small>`;
    } else if (cosmetic) action = `<button data-equip="${item.id}">${worn ? 'Unequip' : 'Equip'}</button>`;
    return `<article class="up ${price === null ? 'owned' : ''} ${locked ? 'locked' : ''}">
      ${cosmetic ? `<span class="swatch" style="background:${item.color}"></span>` : icon(item.id, item.cat, (i * 47) % 360)}
      <h3>${item.name}</h3><em>${status}</em><p>${cosmetic ? `Cosmetic only. Changes your ${item.slot}.` : item.desc}</p>${action}
      ${cosmetic ? `<button class="ghost" data-try="${item.id}">Preview</button>` : ''}</article>`;
  }

  return {
    html() {
      const items = tab === 'cosmetics' ? COSMETICS : UPGRADES.filter((x) => x.cat === tab);
      const colors = look(state);
      const t = COSMETICS.find((x) => x.id === trying);
      if (t) colors[t.slot] = t.color;
      return `<nav>${TABS.map((t2) => `<button data-cat="${t2}" class="${t2 === tab ? 'on' : ''}">${t2}</button>`).join('')}</nav>
        <div class="shop"><aside>${preview({ ...DEFAULT_LOOK, ...colors }, state.levels)}<small>${t ? `Previewing ${t.name}` : 'Your equipment'}</small></aside>
        <div class="grid">${items.map(card).join('')}</div></div>`;
    },
    /** Returns what was bought, if anything. */
    click({ dataset }) {
      if (dataset.cat) { tab = dataset.cat; trying = null; }
      if (dataset.try) trying = dataset.try;
      if (dataset.equip) { toggleEquip(state, dataset.equip); trying = null; onChange(); }
      if (!dataset.buy) return null;
      const paid = buy(state, economy, dataset.buy);
      if (!paid) return null;
      trying = null;
      onChange();
      return { paid, name: [...UPGRADES, ...COSMETICS].find((x) => x.id === dataset.buy).name };
    },
  };
}
