const PANELS = { Tab: 'bag', KeyB: 'book', KeyE: 'depot' };

/** What a key press means for the menus: 'open:x', 'close', 'pause', 'ignore' or null (not a menu key). */
export function panelAction(code, repeat, openPanel, atDepot, atShop = false, atPortal = false) {
  const panel = PANELS[code];
  if (openPanel) {
    if (code !== 'Tab' && code !== 'Escape' && panel !== openPanel) return null;
    return repeat ? 'ignore' : code === 'Escape' ? 'pause' : 'close';
  }
  if (!panel) return null;
  if (repeat) return 'ignore';
  if (code !== 'KeyE') return `open:${panel}`;
  return atDepot ? 'open:depot' : atShop ? 'open:shop' : atPortal ? 'open:portal' : 'ignore';
}
