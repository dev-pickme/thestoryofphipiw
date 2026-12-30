import { scene, background, withHUD } from './helpers.js';
import { el, img } from '../ui/dom.js';
import { Button } from '../ui/Button.js';
import { manifest } from '../assets/manifest.js';
import { buyFore } from '../core/GameState.js';
import { save } from '../core/Save.js';

const drinks = [
  { id: 'matcha', title: 'Racik Matcha', icon: 'matcha_true', money: '+5K', love: '+35', description: 'Buat matcha dengan resep terbaikmu', disabled: false },
  { id: 'kopi', title: 'Racik Kopi', icon: 'kopi_true', money: 'Gratis', love: '+45', description: 'Grinding kopimu biar makin kalcer', disabled: false },
  { id: 'fore', title: 'Beli Minuman', icon: 'fore_true', money: '-10K', love: '+30', description: 'Beli aja biar praktis & ga ribet', disabled: false }
];

function badge(iconKey, text) {
  const item = el('span', 'meracik-badge');
  item.append(img(manifest[iconKey]), el('span', '', text));
  return item;
}

export default scene((m, root) => {
  background(root, 'cs_light');
  root.append(el('div', 'meracik-overlay'));

  const panel = el('section', 'meracik-panel');
  const header = el('header', 'meracik-header');
  header.append(el('h1', '', 'Pilih Minuman'), el('p', '', 'Kamu mau meracik minuman apa?'));

  let notifNode = null;
  let notifTimer = 0;

  function showInsufficientMoney() {
    clearTimeout(notifTimer);
    notifNode?.remove();
    notifNode = el('div', 'meracik-notif');
    notifNode.setAttribute('role', 'status');
    notifNode.append(
      el('p', 'meracik-notif-title', 'Yaaaah uang kamu ga cukup'),
      el('p', 'meracik-notif-subtitle', 'Kamu bisa pilih kegiatan lain yang ga butuh uang kok')
    );
    root.append(notifNode);
    notifTimer = setTimeout(() => {
      notifNode?.remove();
      notifNode = null;
    }, 4000);
  }

  const row = el('div', 'meracik-row');
  for (const drink of drinks) {
    const action = drink.disabled ? null : () => {
      if (drink.id === 'matcha') { m.go('loading_matcha'); return; }
      if (drink.id === 'kopi') { m.go('loading_coffee'); return; }
      if (buyFore()) {
        save();
        m.go('buy_fore_finish');
      } else {
        showInsufficientMoney();
      }
    };
    const card = Button('', action, 'meracik-card' + (drink.disabled ? '' : ' is-active'), drink.disabled);
    const icon = img(manifest[drink.icon], 'meracik-card-icon');
    const body = el('div', 'meracik-card-body');
    const cardHeader = el('div', 'meracik-card-header');
    const rewards = el('div', 'meracik-rewards');
    rewards.append(badge('moneyIcon', drink.money), badge('loveIcon', drink.love));
    cardHeader.append(el('strong', '', drink.title), rewards);
    body.append(cardHeader, el('p', 'meracik-card-desc', drink.description));
    card.append(icon, body);
    row.append(card);
  }

  const backWrap = el('div', 'meracik-back-wrap');
  backWrap.append(Button('Kembali Pilih Kegiatan', () => m.go('minigame_selector'), 'meracik-back-button'));

  panel.append(header, row, backWrap);
  root.append(panel);

  return withHUD(root, () => {
    clearTimeout(notifTimer);
    notifNode?.remove();
  });
});
