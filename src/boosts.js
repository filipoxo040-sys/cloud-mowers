// Temporary services from factories and floating shops. Pure logic; Coins and bag are the shared ones.
import { BOOST_EFFECTS as E } from './config.js';
export const BOOSTS = {
  fuel: { name: 'Fluff Fuel', desc: `+${Math.round((E.fuel.power - 1) * 100)}% cutting speed`, seconds: E.fuel.seconds },
  magnet: { name: 'Magnet Tonic', desc: `+${E.magnet.range} m pickup range`, seconds: E.magnet.seconds },
};
export const createBoosts = () => ({ fuel: 0, magnet: 0 });
export const boostPower = (b) => (b.fuel > 0 ? E.fuel.power : 1);
export const boostRange = (b) => (b.magnet > 0 ? E.magnet.range : 0);
export const tickBoosts = (b, dt) => { for (const k in b) b[k] = Math.max(0, b[k] - dt); };

/** Floating shop: pay Coins once. Refused while the same boost is still running. */
export function buyBoost(boosts, economy, id, price) {
  const item = BOOSTS[id];
  if (!item || !(price > 0) || boosts[id] > 0 || economy.coins < price) return 0;
  economy.coins -= price;
  boosts[id] = item.seconds;
  return price;
}

/** Factory: turn cloud from the bag into boosts. No Coins are created. */
export function process(boosts, economy, recipe) {
  if (economy.bag[recipe.type] < recipe.units || recipe.gives.some((id) => boosts[id] > 0)) return false;
  economy.bag[recipe.type] -= recipe.units;
  for (const id of recipe.gives) boosts[id] = BOOSTS[id].seconds;
  return true;
}
