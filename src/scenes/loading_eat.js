import { scene } from './helpers.js';
import { MINIGAME_ASSETS } from '../assets/manifest.js';
import { MinigameLoading } from '../ui/MinigameLoading.js';

export default scene((m, root) => MinigameLoading(root, {
  gameTitle: 'Makan Bersama',
  asset: 'sate',
  artClass: 'minigame-preview',
  keys: MINIGAME_ASSETS.eat,
  audioTracks: ['minigame_run'],
  playLabel: 'Mulai Makan Bersama',
  manager: m,
  done: () => m.go('eat')
}));
