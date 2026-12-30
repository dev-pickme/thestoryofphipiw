import { scene, menuBackground } from './helpers.js';
import { el, img } from '../ui/dom.js';
import { Button } from '../ui/Button.js';
import { manifest } from '../assets/manifest.js';
import { GameState, reset } from '../core/GameState.js';

const items = [
  {
    id: 'run',
    title: 'Lari Bersama',
    description: 'Kumpulkan cinta dan hindari rintangan',
    icon: 'flags',
    disabled: false
  },
  {
    id: 'eat',
    title: 'Makan Bersama',
    description: 'Ambil sushi kesukaan',
    icon: 'sate',
    disabled: false
  },
  {
    id: 'matcha',
    title: 'Racik Matcha',
    description: 'Buat matcha dengan resep terbaikmu',
    icon: 'matcha_true',
    disabled: false
  },
  {
    id: 'coffee',
    title: 'Racik Kopi',
    description: 'Grinding kopimu biar makin kalcer',
    icon: 'kopi_true',
    disabled: false,
    cropIcon: true
  }
];

export default scene((m, root) => {
  delete GameState.flags?.standaloneMinigame;
  delete GameState.flags?.standaloneCoffee;
  menuBackground(root);

  const panel = el('section', 'minigame-menu-panel');
  const header = el('div', 'minigame-menu-header');
  header.append(el('h1', '', 'Minigame'));

  const grid = el('div', 'minigame-menu-grid');
  for (const item of items) {
    const action = item.disabled ? null : () => {
      if (item.id === 'run') {
        reset();
        GameState.flags.standaloneMinigame = 'run';
        GameState.flags.runPrologue = false;
        m.go('loading_run');
      } else if (item.id === 'eat') {
        reset();
        GameState.flags.standaloneMinigame = 'eat';
        m.go('loading_eat');
      } else if (item.id === 'coffee') {
        reset();
        GameState.flags.standaloneMinigame = 'coffee';
        m.go('loading_coffee');
      } else if (item.id === 'matcha') {
        reset();
        GameState.flags.standaloneMinigame = 'matcha';
        m.go('loading_matcha');
      }
    };

    const card = Button('', action, 'minigame-menu-card' + (item.disabled ? ' is-disabled' : ''), item.disabled);
    const titleWrap = el('div', 'minigame-menu-card-title');
    titleWrap.append(el('strong', '', item.title));
    if (item.comingSoon) titleWrap.append(el('span', 'minigame-menu-soon', '(Akan Datang)'));

    const desc = el('p', 'minigame-menu-card-desc', item.description);
    const iconBox = el('div', 'minigame-menu-icon-box');
    const iconInner = el('div', 'minigame-menu-icon-inner' + (item.cropIcon ? ' is-cropped' : ''));
    iconInner.append(img(manifest[item.icon]));
    iconBox.append(iconInner);

    card.append(titleWrap, desc, iconBox);
    grid.append(card);
  }

  const footer = el('div', 'minigame-menu-footer');
  footer.append(Button('Kembali Ke Main Menu', () => m.go('main_menu'), 'minigame-menu-back'));

  panel.append(header, grid, footer);
  root.append(panel);
});
