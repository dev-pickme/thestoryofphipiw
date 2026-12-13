import { dialogScene } from './dialog.js';
import { GameState, canRun } from '../core/GameState.js';
import lines from '../data/dialogs/story_room.json';
export default manager => {
 const monthLines = lines.months[(GameState.currentMonth - 1) % lines.months.length];
 return dialogScene(canRun() ? monthLines : [...lines.recovery, ...monthLines.slice(-1)], 'minigame_selector')(manager);
};
