import { dialogScene } from './dialog.js';
import { GameState } from '../core/GameState.js';
import lines from '../data/dialogs/prologue_gbk_first_meet.json';
export default dialogScene(lines, () => { GameState.flags.runPrologue = true; return 'loading_run'; });
