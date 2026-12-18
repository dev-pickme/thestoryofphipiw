import { scene } from './helpers.js';
import { startRunner } from '../minigames/run/engine.js';
import { GameState, awardRun, canRun, recordFall } from '../core/GameState.js';
import { save } from '../core/Save.js';
export function runScene(prologue) { return scene((m, root) => {
 const standalone = Boolean(GameState.flags.standaloneMinigame);
 GameState.flags.runPrologue = prologue;
 const key = prologue ? 'run:prologue' : 'run:' + GameState.currentMonth;
 if (GameState.flags[key]) { queueMicrotask(() => m.go(GameState.flags[key].fallen && !standalone ? 'story_injury' : 'run_result')); return; }
 if (!prologue && !standalone && !canRun()) { queueMicrotask(() => m.go('minigame_selector')); return; }
 return startRunner(root, m, (hearts, won, fallen) => {
  if (fallen) recordFall(hearts); else awardRun(hearts, won, prologue);
  // Save the next scene atomically with the award so refresh cannot resume a failed run.
  GameState.scene = fallen && !standalone ? 'story_injury' : 'run_result'; GameState.dialogIndex = 0; save(); m.go(GameState.scene);
 }, { extreme: !prologue });
}); }

