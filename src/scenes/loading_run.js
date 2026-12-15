import { scene, withHUD } from './helpers.js';
import { RunLoading } from '../ui/RunLoading.js';
import { GameState } from '../core/GameState.js';

export default scene((manager, root) => {
 const prologue = GameState.flags.runPrologue === true;
 const gender = GameState.character;
 return withHUD(root, RunLoading(root, {
  title: 'Bersiap untuk berlari',
  subtitle: 'Menyiapkan lintasan...',
  asset: gender + '_run',
  seconds: 1.6,
  manager,
  done: () => manager.go(prologue ? 'minigame_running' : 'minigame_run')
 }));
});
