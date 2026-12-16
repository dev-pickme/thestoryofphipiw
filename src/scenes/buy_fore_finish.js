import { scene, background, withHUD } from './helpers.js';
import { el, img } from '../ui/dom.js';
import { Button } from '../ui/Button.js';
import { manifest } from '../assets/manifest.js';
import { GameState } from '../core/GameState.js';

function rewardBadge(iconKey, text) {
  const item = el('span', 'fore-finish-badge');
  item.append(img(manifest[iconKey]), el('span', '', text));
  return item;
}

export default scene((m, root) => {
  background(root, 'cs_light');

  const panel = el('section', 'meracik-panel');
  const header = el('header', 'meracik-header');
  header.append(el('h1', '', 'Selamat Menikmati'), el('p', '', 'Kamu beli kopi buat dinikmati bareng'));

  const media = el('div', 'fore-finish-media');
  media.append(img(manifest.fore_result, 'fore-finish-coffee'));

  const rewards = el('div', 'fore-finish-rewards');
  rewards.append(rewardBadge('moneyIcon', '-10K'), rewardBadge('loveIcon', '+25'));

  const next = Button('Lanjut Ngopi Bareng', () => {
    GameState.dialogIndex = 0;
    m.go('storyline_buy_fore');
  }, 'fore-finish-button');

  panel.append(header, media, rewards, next);
  root.append(panel);

  return withHUD(root);
});
