import { MINIGAME_ASSETS } from '../assets/manifest.js';
import { MinigameLoading } from './MinigameLoading.js';

export function RunLoading(root, { asset, manager, done }) {
  return MinigameLoading(root, {
    gameTitle: 'Lari Bersama',
    asset,
    artClass: 'run-character',
    keys: MINIGAME_ASSETS.run,
    audioTracks: ['minigame_run'],
    playLabel: 'Mulai Lari',
    manager,
    done
  });
}
