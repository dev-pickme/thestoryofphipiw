import { dialogScene } from './dialog.js';
import { GameState, advanceMonth } from '../core/GameState.js';
import lines from '../data/dialogs/storyline_buy_fore.json';

export default manager => dialogScene(lines[(GameState.currentMonth - 1) % lines.length], () => advanceMonth())(manager);
