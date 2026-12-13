import { GameState } from './GameState.js';
// Register local tracks later with audio.register('bgm', url). No missing network requests.
class AudioManager {
  tracks = new Map(); context = null; dialogueVoices = new Set(); nextSyllableAt = 0; sfxBus = null;
  register(name, url) { const track = new Audio(url); track.loop = name === 'bgm'; this.tracks.set(name, track); }
  unlock() { try { this.context ??= new AudioContext(); if (!this.sfxBus) { this.sfxBus = this.context.createGain(); this.sfxBus.connect(this.context.destination); } this.context.resume().catch(() => {}); this.sync(); } catch {} }
  sync() { const s = GameState.settings, track = this.tracks.get('bgm'); if (this.sfxBus) this.sfxBus.gain.setValueAtTime(s.sfx ? s.sfxVolume ?? .65 : 0, this.context.currentTime); if (!s.sfx || s.sfxVolume === 0) this.stopDialogue(); if (track) { track.volume = s.bgmVolume ?? .65; if (s.bgm) track.play().catch(() => {}); else track.pause(); } }
  sfx(kind = 'click') { if (!GameState.settings.sfx || GameState.settings.sfxVolume === 0 || !this.sfxBus) return; const t = this.context.currentTime, osc = this.context.createOscillator(), gain = this.context.createGain(); osc.type = 'sine'; osc.frequency.value = kind === 'heart' ? 880 : 440; gain.gain.setValueAtTime(.035, t); gain.gain.exponentialRampToValueAtTime(.001, t + .07); osc.connect(gain); gain.connect(this.sfxBus); osc.onended = () => { osc.disconnect(); gain.disconnect(); }; osc.start(t); osc.stop(t + .08); }
  // Short vowel-like syllables follow the typewriter, without network or voice files.
  talk(character, speaker = 'narrator') {
    const ctx = this.context;
    if (!GameState.settings.sfx || GameState.settings.sfxVolume === 0 || !ctx || !this.sfxBus || ctx.state !== 'running' || !/[\p{L}\p{N}]/u.test(character)) return;
    const t = ctx.currentTime;
    if (t < this.nextSyllableAt) return;
    this.nextSyllableAt = t + .06;
    const code = character.toLowerCase().codePointAt(0);
    const pitch = ({ male: 130, female: 195, narrator: 160 }[speaker] || 160) * (0.92 + (code % 9) * .02);
    const osc = ctx.createOscillator(), vowel = ctx.createBiquadFilter(), gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(pitch, t);
    osc.frequency.exponentialRampToValueAtTime(pitch * .88, t + .075);
    vowel.type = 'bandpass'; vowel.frequency.value = [800, 550, 300, 500, 350][code % 5]; vowel.Q.value = 2.4;
    gain.gain.setValueAtTime(.0001, t);
    gain.gain.exponentialRampToValueAtTime(.045, t + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, t + .075);
    osc.connect(vowel); vowel.connect(gain); gain.connect(this.sfxBus);
    const voice = { osc, vowel, gain }; this.dialogueVoices.add(voice);
    osc.onended = () => { osc.disconnect(); vowel.disconnect(); gain.disconnect(); this.dialogueVoices.delete(voice); };
    osc.start(t); osc.stop(t + .08);
  }
  stopDialogue() {
    this.nextSyllableAt = 0;
    for (const voice of this.dialogueVoices) { voice.gain.gain.cancelScheduledValues(this.context.currentTime); voice.gain.gain.setValueAtTime(0, this.context.currentTime); voice.osc.stop(); }
    this.dialogueVoices.clear();
  }
}
export const audio = new AudioManager();
