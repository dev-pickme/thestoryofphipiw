import { GameState, update } from './GameState.js';
import { save } from './Save.js';
import { audio } from './Audio.js';
export class SceneManager {
  constructor(root, scenes) { this.root = root; this.scenes = scenes; this.current = null; this.paused = false; this.transitioning = false; }
  async go(name, options = {}) {
    if (this.transitioning || !this.scenes[name]) return;
    this.transitioning = true; this.current?.exit?.(); this.root.classList.add('fade');
    await new Promise(r => setTimeout(r, 120));
    this.root.replaceChildren();
    if (!options.resume) GameState.dialogIndex = 0;
    update({ scene: name }); audio.forScene(name, { restart: name === 'minigame_run' || name === 'minigame_running' });
    this.current = this.scenes[name](this);
    this.transitioning = false;
    this.current.enter(); this.root.dataset.scene = name; document.body.dataset.scene = name; window.dispatchEvent(new Event('scenechange')); save();
    this.root.classList.remove('fade');
    this.root.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
  }
}
