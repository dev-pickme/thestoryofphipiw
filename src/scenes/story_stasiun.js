import { dialogScene } from './dialog.js';
import { GameState, advanceMonth } from '../core/GameState.js';
import lines from '../data/dialogs/story_stasiun.json';
export default manager => dialogScene(lines[GameState.flags['action:' + GameState.currentMonth] === 'NONTON' ? 'nonton' : 'nongkrong'], () => advanceMonth())(manager);
