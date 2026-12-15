import { dialogScene } from './dialog.js';
import lines from '../data/dialogs/prologue_gbk_after_minigame.json';
import { GameState } from '../core/GameState.js';
export default manager => dialogScene(GameState.flags['exhausted:prologue'] ? [{speaker:'partner',text:'Energinya tadi habis, ya? Tidak apa-apa. Kita istirahat dulu; hati yang terkumpul tetap berarti.',sprite:'default',bg:'gbk'}, ...lines] : lines, 'prologue_caffee')(manager);
