import { scene } from './helpers.js';
import { MINIGAME_ASSETS } from '../assets/manifest.js';
import { MinigameLoading } from '../ui/MinigameLoading.js';

export default scene((m, root) => MinigameLoading(root, {
  gameTitle: 'Racik Matcha',
  asset: 'matcha_true',
  artClass: 'minigame-preview',
  keys: MINIGAME_ASSETS.matcha,
  playLabel: 'Mulai Meracik Matcha',
  manager: m,
  done: () => m.go('matcha')
}));
