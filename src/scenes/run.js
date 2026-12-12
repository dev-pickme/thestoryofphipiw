import { scene, withHUD } from './helpers.js';
import { startRunner } from '../minigames/run/engine.js';
import { GameState, awardRun } from '../core/GameState.js';
import { save } from '../core/Save.js';
export function runScene(prologue) { return scene((m, root) => {
 GameState.flags.runPrologue = prologue;
 const key = prologue ? 'run:prologue' : 'run:' + GameState.currentMonth;
 if (GameState.flags[key]) { queueMicrotask(() => m.go('run_result')); return; }
 return withHUD(root, startRunner(root, m, (hearts, won) => { awardRun(hearts, won, prologue); save(); m.go('run_result'); }));
}); }

