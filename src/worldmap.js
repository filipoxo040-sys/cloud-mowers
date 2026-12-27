import { WORLDS, unlockWorld, previousLocked } from './worlds.js';
import { MATERIALS } from './economy.js';

const fmt = (n) => n.toLocaleString('en-US');

/** The World Portal page shown inside the shared panel. */
export function createWorldMap(progress, economy, previews, travel) {
  return {
    html() {
      return `<div class="grid worlds">${WORLDS.map((w) => {
        const before = previousLocked(progress, w.id);
        const open = progress.unlocked.has(w.id), here = progress.current === w.id, short = w.price - economy.coins;
        const types = w.types.map((t) => `${MATERIALS[t].name} ×${MATERIALS[t].multiplier.toFixed(1)}`).join(', ') || 'Revealed in the next update';
        const action = !w.ready ? '<button disabled>Coming in 4B</button>'
          : open ? `<button data-travel="${w.id}" ${here ? 'disabled' : ''}>${here ? 'You are here' : 'Travel'}</button>`
            : `<button data-unlock="${w.id}" ${before || short > 0 ? 'disabled' : ''}>Unlock <i class="coin"></i>${fmt(w.price)}</button>`;
        const note = !w.ready ? `Price: ${fmt(w.price)} Coins` : open ? 'Unlocked' : before ? `Unlock ${before.name} first` : short > 0 ? `Locked: ${fmt(short)} more Coins needed` : 'Locked: you can afford it';
        return `<article class="up ${open ? 'owned' : ''} ${w.ready ? '' : 'locked'}">
          <div class="shot ${w.id}" ${previews[w.id] ? `style="background-image:url(${previews[w.id]})"` : ''}></div>
          <h3>${w.name}</h3><em>${types}</em><p>${w.blurb}</p>${open ? '' : `<div class="bar goal"><i style="width:${Math.min(100, (100 * economy.coins) / w.price)}%"></i></div>`}${action}<small>${note}</small></article>`;
      }).join('')}</div>`;
    },
    click({ dataset }) {
      if (dataset.travel) return { travel: () => travel(dataset.travel) };
      const paid = dataset.unlock ? unlockWorld(progress, economy, dataset.unlock) : 0;
      return paid ? { paid, name: `${WORLDS.find((w) => w.id === dataset.unlock).name} unlocked` } : null;
    },
  };
}
