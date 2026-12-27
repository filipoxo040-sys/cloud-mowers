import { MATERIALS, used, unitPrice, stackValue, bagValue, sell, sellAll } from './economy.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString('en-US');
const coin = '<i class="coin"></i>';

function icon(key, locked) {
  const fill = locked ? '#b7c3d6' : key === 'rainbow' ? 'url(#rainbow)' : MATERIALS[key].color;
  const stars = key === 'cosmic' && !locked ? '<path d="M20 22h4M22 20v4M40 28h4M42 26v4" stroke="#fff" stroke-width="1.5"/>' : '';
  return `<svg class="cloud" viewBox="0 0 64 44" aria-hidden="true"><path fill="${fill}" stroke="#17365c" stroke-width="2.5"
    d="M16 39a12 12 0 0 1-1-24A15 15 0 0 1 42 11a11 11 0 0 1 10 9 10 10 0 0 1-3 19z"/>${stars}
    ${locked ? '<text x="32" y="32" text-anchor="middle" font-size="20" font-weight="800" fill="#fff">?</text>' : ''}</svg>`;
}

export function createUI(economy, { onSold, onClose, shop, map, extra = {}, lockMs = () => 750 }) {
  const pages = { shop: { title: 'Upgrade Shop', html: () => shop.html(), click: (b) => shop.click(b) },
    portal: { title: 'World Portal', html: () => map.html(), click: (b) => map.click(b) }, ...extra };
  let open = null, shown = 0, selling = false, gain = 0, gainType = '', gainTimer = 0;
  const panel = $('panel'), body = $('panel-body');
  const known = (k) => economy.collected[k] > 0;
  const note = $('sold');
  // A finished notice must be removed: CSS animations restart when a hidden panel is shown again.
  const clearNote = () => { note.classList.remove('show'); note.textContent = ''; };
  note.addEventListener('animationend', clearNote);

  function card(key, book) {
    const m = MATERIALS[key], locked = !known(key);
    const detail = book
      ? `<dl><dt>Collected</dt><dd>${fmt(economy.collected[key])}</dd><dt>Earned</dt><dd>${coin}${fmt(economy.earned[key])}</dd></dl>`
      : `<b class="qty">${fmt(economy.bag[key])}</b>`;
    return `<article class="card ${locked ? 'locked' : ''}" style="--tint:${m.color}">${icon(key, locked)}
      <h3>${locked && book ? 'Undiscovered' : m.name}</h3><small>${m.rarity}</small><span class="mult">×${m.multiplier.toFixed(1)}</span>${detail}</article>`;
  }

  function render() {
    const keys = Object.keys(MATERIALS), total = used(economy);
    const depot = open === 'depot';
    $('panel-title').textContent = depot ? 'Cloud Depot' : open === 'book' ? 'Collection Book' : 'Backpack';
    $('tabs').hidden = depot || open in pages;
    panel.firstElementChild.classList.toggle('wide', open in pages);
    if (open in pages) {
      $('panel-title').textContent = pages[open].title;
      body.innerHTML = pages[open].html();
      return;
    }
    for (const b of $('tabs').children) b.classList.toggle('on', b.dataset.tab === open);
    if (depot) {
      body.innerHTML = `<p class="balance">Your balance <strong>${coin}${fmt(economy.coins)}</strong></p>` + keys.map((k) => {
        const m = MATERIALS[k];
        return `<div class="row" style="--tint:${m.color}">${icon(k)}<div><h3>${m.name}</h3>
          <small>${economy.bag[k]} units, ×${m.multiplier.toFixed(1)}, ${unitPrice(k)} Coins each</small></div>
          <strong>${coin}${fmt(stackValue(economy, k))}</strong>
          <button data-sell="${k}" ${economy.bag[k] && !selling ? '' : 'disabled'}>Sell</button></div>`;
      }).join('') + `<button class="all" data-sell="all" ${total && !selling ? '' : 'disabled'}>Sell all for ${fmt(bagValue(economy))} Coins</button>`;
    } else if (open === 'book') {
      body.innerHTML = `<p>${keys.filter(known).length} of ${keys.length} clouds discovered. Other clouds drift in worlds you can’t reach yet.</p>
        <div class="grid">${keys.map((k) => card(k, true)).join('')}</div>`;
    } else {
      body.innerHTML = `<p>${total} of ${economy.capacity} units packed, worth ${fmt(bagValue(economy))} Coins at the Depot</p>
        <div class="bar"><i style="width:${(100 * total) / economy.capacity}%"></i></div>
        <div class="grid">${keys.map((k) => card(k, false)).join('')}</div>`;
    }
  }

  function close(resume) {
    if (!open) return;
    open = null;
    clearNote();
    panel.hidden = true;
    onClose(resume);
  }

  function flyCoins(from) {
    const to = $('coins').getBoundingClientRect(), at = from.getBoundingClientRect();
    for (let i = 0; i < 14; i++) {
      const c = document.createElement('i');
      c.className = 'coin flying';
      document.body.append(c);
      const x = at.left + at.width / 2 + (Math.random() - 0.5) * 90, y = at.top + (Math.random() - 0.5) * 30;
      c.animate([{ transform: `translate(${x}px,${y}px) scale(.5)` },
        { transform: `translate(${x + (Math.random() - 0.5) * 120}px,${y - 70}px) scale(1.4)`, offset: 0.35 },
        { transform: `translate(${to.left}px,${to.top}px) scale(1)` }],
      { duration: 650, delay: i * 30, easing: 'ease-in-out', fill: 'both' }).onfinish = () => c.remove();
    }
  }

  function announce(text) {
    clearNote();
    note.textContent = text;
    void note.offsetWidth;
    note.classList.add('show');
  }

  panel.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.id === 'close') return close(true);
    if (button.dataset.tab) { clearNote(); open = button.dataset.tab; return render(); }
    if (open in pages) {
      const d = button.dataset;
      if (selling && (d.buy || d.unlock || d.travel || d.process)) return;
      const bought = pages[open].click(button);
      if (bought?.goto) { open = bought.goto; return render(); }
      if (bought?.travel) { close(true); return bought.travel(); }
      if (bought) {
        selling = true;
        announce(`${bought.name}! −${fmt(bought.paid)}${bought.unit ? ` ${bought.unit}` : ''}`);
        setTimeout(() => { selling = false; if (open) render(); }, 350);
      }
      return render();
    }
    const what = button.dataset.sell;
    if (!what || selling) return;
    const paid = what === 'all' ? sellAll(economy) : sell(economy, what);
    if (!paid) return;
    selling = true; // ignore further clicks until the animation is over
    flyCoins(button);
    onSold(paid);
    render();
    announce(`+${fmt(paid)} Coins`);
    setTimeout(() => { selling = false; if (open) render(); }, lockMs());
  });

  return {
    get open() { return open; },
    show(name) { clearNote(); open = name; panel.hidden = false; render(); },
    close,
    /** Aggregates pickups into one short notification. */
    collected(got) {
      for (const [k, n] of Object.entries(got)) {
        if (!n) continue;
        if (k !== gainType || gainTimer <= 0) gain = 0;
        gain += n; gainType = k; gainTimer = 1.6;
        $('gain').innerHTML = `${icon(k)} +${gain} ${MATERIALS[k].name}`;
        const bag = $('bag');
        bag.classList.remove('pop'); void bag.offsetWidth; bag.classList.add('pop');
      }
    },
    update(dt) {
      gainTimer -= dt;
      $('gain').classList.toggle('show', gainTimer > 0);
      const total = used(economy), full = total >= economy.capacity;
      $('bag-count').textContent = `${total} / ${economy.capacity}`;
      $('bag-fill').style.width = `${(100 * total) / economy.capacity}%`;
      $('bag').classList.toggle('full', full);
      $('bag-label').textContent = full ? 'BACKPACK FULL' : 'BACKPACK';
    },
    /** Runs every frame, even while a panel is open, so the balance counts up. */
    tick(dt) {
      shown += (economy.coins - shown) * Math.min(1, dt * 6);
      if (Math.abs(economy.coins - shown) < 1) shown = economy.coins;
      $('coin-count').textContent = fmt(Math.round(shown));
    },
  };
}
