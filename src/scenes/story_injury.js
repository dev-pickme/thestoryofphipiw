import { dialogScene } from './dialog.js';
import { advanceMonth } from '../core/GameState.js';
import lines from '../data/dialogs/story_injury.json';
export default dialogScene(lines, () => advanceMonth());
