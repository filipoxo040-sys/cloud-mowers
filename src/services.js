import { BOOSTS, buyBoost, process } from './boosts.js';
import { MATERIALS } from './economy.js';

const fmt = (n) => n.toLocaleString('en-US');
const card = (title, tag, text, action, note) => `<article class="up"><h3>${title}</h3><em>${tag}</em><p>${text}</p>${action}<small>${note}</small></article>`;

/** Panel pages for factories ('works') and floating shops ('market'). */
export function createServices(boosts, economy, recipe, prices) {
  const running = (ids) => ids.find((id) => boosts[id] > 0);
  return {
    works: {
      title: 'Cloud Factory',
      html() {
        const r = recipe(), busy = running(r.gives), have = economy.bag[r.type];
        const result = r.gives.map((id) => `${BOOSTS[id].name}: ${BOOSTS[id].desc} for ${BOOSTS[id].seconds} s`).join('. ');
        return `<div class="grid">${card('Process a batch', `${r.units} ${MATERIALS[r.type].name}`, result,
          `<button data-process="1" ${busy || have < r.units ? 'disabled' : ''}>Start the machines</button>`,
          busy ? 'Already running' : have < r.units ? `You carry ${have} of ${r.units}` : 'Uses cloud from your backpack')}</div>`;
      },
      click({ dataset }) {
        return dataset.process && process(boosts, economy, recipe()) ? { paid: recipe().units, name: 'Batch processed', unit: 'units' } : null;
      },
    },
    market: {
      title: 'Floating Shop',
      html() {
        const items = Object.entries(BOOSTS).map(([id, item]) => {
          const short = prices()[id] - economy.coins;
          return card(item.name, `${item.seconds} seconds`, item.desc,
            `<button data-buy="${id}" ${boosts[id] > 0 || short > 0 ? 'disabled' : ''}><i class="coin"></i>${fmt(prices()[id])}</button>`,
            boosts[id] > 0 ? `Active: ${Math.ceil(boosts[id])} s left` : short > 0 ? `${fmt(short)} more Coins needed` : 'You can afford this');
        }).join('');
        return `<div class="grid">${items}${card('Equipment catalogue', 'Permanent upgrades', 'The same upgrades and prices as at headquarters.',
          '<button data-goto="shop">Browse</button>', 'Delivered by balloon')}</div>`;
      },
      click({ dataset }) {
        if (dataset.goto) return { goto: dataset.goto };
        const paid = dataset.buy ? buyBoost(boosts, economy, dataset.buy, prices()[dataset.buy]) : 0;
        return paid ? { paid, name: BOOSTS[dataset.buy].name } : null;
      },
    },
  };
}
