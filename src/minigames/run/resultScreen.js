import { scene, background, withHUD } from '../../scenes/helpers.js';
import { el } from '../../ui/dom.js';
import { Card } from '../../ui/Card.js';
import { Button } from '../../ui/Button.js';
import { GameState } from '../../core/GameState.js';
export default scene((m, root) => {
 background(root, 'gbk'); const standalone = Boolean(GameState.flags.standaloneMinigame), prologue = GameState.flags.runPrologue, result = GameState.flags[prologue ? 'run:prologue' : 'run:' + GameState.currentMonth];
 if (!result) { queueMicrotask(() => m.go('loading_run')); return; }
 const panel = Card('ending-panel'), name = GameState.character === 'male' ? 'Phi' : 'Piwww', other = GameState.character === 'male' ? 'Piwww' : 'Phi';
 const nextLabel = standalone ? 'Kembali ke Menu Minigame' : 'Lanjutkan Cerita';
 const nextAction = () => {
  if (standalone) { delete GameState.flags.standaloneMinigame; m.go('minigame_menu'); return; }
  m.go(prologue ? 'prologue_gbk_after_minigame' : 'story_gbk_after_run');
 };
 panel.append(el('p', 'eyebrow', 'GARIS FINISH'), el('h1', '', result.won ? 'Kamu Menang!' : 'Tetap Seru Bareng Kamu'), el('p', '', '1. ' + (result.won ? name : other) + '   ·   2. ' + (result.won ? other : name)), el('p', 'result-love', '+' + result.love + ' cinta'), el('p', '', result.multiplier === 2 ? 'Pelari kalcer · (' + result.hearts + ' hati + 5 bonus juara) × 2' : result.hearts + ' hati terkumpul + bonus ' + (result.love - result.hearts)), Button(nextLabel, nextAction)); root.append(panel); return withHUD(root);
});

