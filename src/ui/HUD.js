import { el, img } from './dom.js';
import { manifest } from '../assets/manifest.js';
import { GameState, bus } from '../core/GameState.js';
import { maxLovePossible } from '../config/balance.js';
export function HUD(root, options = {}) {
 const hud = el('aside', 'hud'); hud.setAttribute('aria-label', 'Status permainan');
 const values = [];
 for (const [key, cls] of [['loveIcon', 'love'], ['moneyIcon', 'money'], ['monthIcon', 'month']]) {
  const pill = el('div', 'hud-pill ' + cls), value = el('span', 'hud-value');
  const icon = img(manifest[key]);
  if (cls === 'month') { const crop = el('span', 'hud-icon'); crop.append(icon); pill.append(crop); } else pill.append(icon);
  pill.append(value); hud.append(pill); values.push(value);
 }
 const render = () => { values[0].textContent = GameState.love + '/' + maxLovePossible(GameState.totalMonths); values[1].textContent = (options.money ? options.money() : GameState.money).toLocaleString('id-ID'); values[2].textContent = 'Bulan ke ' + Math.min(GameState.currentMonth, GameState.totalMonths) + ' dari ' + GameState.totalMonths; values[2].parentElement.title = 'Tenggat Waktu: ' + GameState.deadline.month + ' bulan tersisa (4 minggu/bulan)'; };
 render(); root.append(hud); return bus.on('change', render);
}

