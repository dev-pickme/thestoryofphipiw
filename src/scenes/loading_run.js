import { scene, withHUD } from './helpers.js';
import { Loading } from '../ui/Loading.js';
import { GameState } from '../core/GameState.js';

export default scene((manager, root) => {
 const prologue = GameState.flags.runPrologue === true;
 const gender = GameState.character;
 return withHUD(root, Loading(root, {
  title: 'Bersiap untuk berlari',
  subtitle: 'Menyiapkan lintasan...',
  asset: gender + '_run',
  seconds: 1.6,
  manager,
  done: () => manager.go(prologue ? 'minigame_running' : 'minigame_run')
 }));
});
