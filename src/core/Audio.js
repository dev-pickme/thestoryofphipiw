import { GameState } from './GameState.js';
// Register local tracks later with audio.register('bgm', url). No missing network requests.
class AudioManager {
  tracks = new Map(); context = null;
  register(name, url) { const track = new Audio(url); track.loop = name === 'bgm'; this.tracks.set(name, track); }
  unlock() { try { this.context ??= new AudioContext(); this.context.resume().catch(() => {}); this.sync(); } catch {} }
  sync() { const track = this.tracks.get('bgm'); if (track) { if (GameState.settings.bgm) track.play().catch(() => {}); else track.pause(); } }
  sfx(kind = 'click') { if (!GameState.settings.sfx || !this.context) return; const t = this.context.currentTime, osc = this.context.createOscillator(), gain = this.context.createGain(); osc.type = 'sine'; osc.frequency.value = kind === 'heart' ? 880 : 440; gain.gain.setValueAtTime(.035, t); gain.gain.exponentialRampToValueAtTime(.001, t + .07); osc.connect(gain); gain.connect(this.context.destination); osc.start(t); osc.stop(t + .08); }
}
export const audio = new AudioManager();
