import { scene, background, withHUD } from './helpers.js';
import { img } from '../ui/dom.js';
import { manifest } from '../assets/manifest.js';
import { GameState } from '../core/GameState.js';
import { save } from '../core/Save.js';
import { DialogBox } from '../ui/DialogBox.js';
export function dialogScene(lines, nextScene) { return scene((m, root) => {
 const bg = background(root, lines[0].bg), male = img('', 'story-character male'), female = img('', 'story-character female'); root.append(male, female);
 const dialog = DialogBox(root, m);
 function show() {
  const d = lines[Math.min(GameState.dialogIndex, lines.length - 1)]; bg.src = manifest[d.bg];
  const speaker = d.speaker === 'player' ? GameState.character : d.speaker === 'partner' ? (GameState.character === 'male' ? 'female' : 'male') : d.speaker;
  const names = { male: 'Phi', female: 'Piwww', narrator: 'Narator' };
  for (const [gender, node] of [['male', male], ['female', female]]) { node.hidden = d.sprite === 'none'; node.className = 'story-character ' + gender + ' ' + d.sprite; node.src = manifest[gender + '_' + (d.sprite === 'none' ? 'default' : d.sprite) + (speaker === gender ? '' : '_mute')]; }
  const name = names[speaker];
  const line = d.text.replaceAll('{player}', names[GameState.character]).replaceAll('{partner}', names[GameState.character === 'male' ? 'female' : 'male']).replaceAll('{love}', String(GameState.loveEarnedThisRound)).replaceAll('{result}', GameState.flags[GameState.flags.runPrologue ? 'run:prologue' : 'run:' + GameState.currentMonth]?.won ? 'menang' : 'kalah');
  dialog.show(name, line, () => { if (GameState.dialogIndex + 1 < lines.length) { GameState.dialogIndex++; save(); show(); } else m.go(typeof nextScene === 'function' ? nextScene() : nextScene); }, speaker === 'narrator' ? 'narratorIcon' : speaker + 'Half'); save();
 }
 show(); return lines[0].bg === 'prologue_first' ? () => dialog.destroy() : withHUD(root, () => dialog.destroy());
}); }

