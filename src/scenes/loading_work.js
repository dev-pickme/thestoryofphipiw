import { scene, withHUD } from './helpers.js';
import { Loading } from '../ui/Loading.js';
import { GameState } from '../core/GameState.js';
import { BALANCE } from '../config/balance.js';
export default scene((m, root) => withHUD(root, Loading(root, { title: 'Bekerja', subtitle: 'senin-jumat', asset: GameState.character + '_working', seconds: BALANCE.WORK_LOADING_SEC, manager: m, done: () => m.go('gajian') })));

