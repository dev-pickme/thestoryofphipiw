import { scene } from './helpers.js';
import { MINIGAME_ASSETS } from '../assets/manifest.js';
import { MinigameLoading } from '../ui/MinigameLoading.js';

export default scene((m, root) => MinigameLoading(root, {
  gameTitle: 'Racik Kopi',
  asset: 'kopi_true',
  artClass: 'minigame-preview',
  keys: MINIGAME_ASSETS.coffee,
  playLabel: 'Mulai Meracik Kopi',
  manager: m,
  done: () => m.go('coffee')
}));
