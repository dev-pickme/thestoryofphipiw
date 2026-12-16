import { scene, background, withHUD } from './helpers.js';
import { el, img } from '../ui/dom.js';
import { manifest } from '../assets/manifest.js';
import { Card } from '../ui/Card.js';
import { Button } from '../ui/Button.js';
import { GameState, chooseAction } from '../core/GameState.js';
import { BALANCE } from '../config/balance.js';
import { save } from '../core/Save.js';

export default scene((m, root) => {
  background(root, 'caffee');
  const panel = Card('choice-panel');
  const row = el('div', 'choice-row cafe-action-row');
  panel.append(
    el('h1', '', 'PILIH AKSI SELANJUTNYA'),
    el('p', '', 'pilih salah satu kegiatan setelah minigame')
  );

  for (const [key, title, text] of [
    ['NONGKRONG', 'Nongkrong', 'Nongkrong ke Blok M'],
    ['NONTON', 'Nonton', 'Menonton film bersama'],
    ['PULANG', 'Pulang', 'Langsung pulang']
  ]) {
    const rule = BALANCE[key];
    const disabled = GameState.money < rule.cost;
    const card = Button('', () => {
      if (chooseAction(key)) {
        save();
        m.go(key.toLowerCase() + '_loading');
      }
    }, 'activity-card cafe-action-card', disabled);

    const top = el('span', 'activity-top');
    top.append(el('strong', '', title));
    if (rule.cost) {
      const badges = el('span', 'activity-badges');
      for (const [icon, label] of [['moneyIcon', '-' + rule.cost / 1000 + 'K'], ['loveIcon', '+' + rule.love]]) {
        const badge = el('span', 'activity-badge');
        badge.append(img(manifest[icon]), el('span', '', label));
        badges.append(badge);
      }
      top.append(badges);
    }
    card.append(top, el('p', '', disabled ? 'Uang tidak cukup' : text));
    card.title = disabled ? 'Uang tidak cukup' : text;
    row.append(card);
  }

  panel.append(row);
  root.append(panel);
  return withHUD(root);
});
