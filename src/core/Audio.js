import { GameState } from './GameState.js';
import { SCENE_MUSIC } from './Music.js';
export const SFX_GAIN = 10;
// Scene tracks are cached so transitions preserve playback position.
class AudioManager {
  tracks = new Map(); musicSources = new WeakMap(); context = null; dialogueVoices = new Set(); nextSyllableAt = 0; sfxBus = null; musicBus = null; activeMusic = null; unlocked = false;
  forScene(scene, { restart = false } = {}) {
    if (scene === 'gajian' || scene.startsWith('loading_') || scene.endsWith('_loading')) {
      for (const track of new Set(this.tracks.values())) { track.pause(); try { track.currentTime = 0; } catch {} }
      this.tracks.delete('bgm'); this.activeMusic = null; this.stopDialogue(); return;
    }
    const name = SCENE_MUSIC[scene];
    if (!name) return;
    if (name === this.activeMusic && !restart) return;
    if (name !== this.activeMusic) this.tracks.get('bgm')?.pause();
    if (!this.tracks.has(name)) { const track = new Audio(import.meta.env.BASE_URL + 'bgm/' + name + '.mp3'); track.loop = true; track.preload = 'auto'; this.tracks.set(name, track); this.routeMusic(track); }
    this.activeMusic = name; this.tracks.set('bgm', this.tracks.get(name));
    if (restart) { try { this.tracks.get(name).currentTime = 0; } catch {} }
    this.sync();
  }
  register(name, url) { const track = new Audio(url); track.loop = name === 'bgm'; this.tracks.set(name, track); this.routeMusic(track); }
  routeMusic(track) {
    if (!this.context || this.musicSources.has(track)) return;
    try { const source = this.context.createMediaElementSource(track); source.connect(this.musicBus); this.musicSources.set(track, source); track.volume = 1; }
    catch { /* Keep native playback if the browser cannot route media through Web Audio. */ }
  }
  unlock() { this.unlocked = true; try { this.context ??= new AudioContext(); if (!this.sfxBus) { this.sfxBus = this.context.createGain(); this.sfxBus.connect(this.context.destination); } if (!this.musicBus) { this.musicBus = this.context.createGain(); this.musicBus.connect(this.context.destination); } for (const track of this.tracks.values()) this.routeMusic(track); this.context.resume().catch(() => {}); this.sync(); } catch {} }
  sync() { const s = GameState.settings, track = this.tracks.get('bgm'); if (this.sfxBus) this.sfxBus.gain.setValueAtTime(s.sfx ? (s.sfxVolume ?? .50) * SFX_GAIN : 0, this.context.currentTime); if (this.musicBus) this.musicBus.gain.setValueAtTime(s.bgm ? (s.bgmVolume ?? .50) * .4 : 0, this.context.currentTime); if (s.dialogue === false || s.dialogueVolume === 0) this.stopDialogue(); if (track) { if (!this.musicSources.has(track)) track.volume = (s.bgmVolume ?? .50) * .4; if (s.bgm && this.unlocked) track.play().catch(() => {}); else track.pause(); } }
  sfx(kind = 'click') {
    if (!GameState.settings.sfx || GameState.settings.sfxVolume === 0 || !this.sfxBus) return;
    const t = this.context.currentTime;
    if (kind === 'pour' || kind === 'powder' || kind === 'whisk' || kind === 'spill') {
      // Filtered white noise burst for liquid pouring, fine powder sifting, bamboo whisking, or liquid spill.
      const isPowder = kind === 'powder';
      const isWhisk = kind === 'whisk';
      const isSpill = kind === 'spill';
      const dur = isPowder ? 0.12 : isWhisk ? 0.11 : isSpill ? 0.24 : 0.16;
      const len = Math.floor(this.context.sampleRate * dur);
      const buf = this.context.createBuffer(1, len, this.context.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = this.context.createBufferSource();
      src.buffer = buf;
      const filter = this.context.createBiquadFilter();
      filter.type = isPowder ? 'highpass' : isSpill ? 'lowpass' : 'bandpass';
      filter.frequency.setValueAtTime(
        isPowder ? 2400 + Math.random() * 900 : isWhisk ? 1450 + Math.random() * 650 : isSpill ? 620 : 750 + Math.random() * 350,
        t
      );
      filter.Q.value = isPowder ? 0.9 : isWhisk ? 2.1 : isSpill ? 1.1 : 1.6;
      const gain = this.context.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(isPowder ? 0.022 : isWhisk ? 0.026 : isSpill ? 0.055 : 0.032, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter); filter.connect(gain); gain.connect(this.sfxBus);
      src.onended = () => { src.disconnect(); filter.disconnect(); gain.disconnect(); };
      src.start(t); src.stop(t + dur + 0.01);
      return;
    }
    const osc = this.context.createOscillator(), gain = this.context.createGain();
    if (kind === 'tinOpen') {
      const pop = this.context.createOscillator(), popGain = this.context.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.exponentialRampToValueAtTime(920, t + 0.09);
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.14);
      pop.type = 'sine';
      pop.frequency.setValueAtTime(1480, t + 0.03);
      pop.frequency.exponentialRampToValueAtTime(680, t + 0.12);
      popGain.gain.setValueAtTime(0.025, t + 0.03);
      popGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.13);
      osc.connect(gain); gain.connect(this.sfxBus);
      pop.connect(popGain); popGain.connect(this.sfxBus);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      pop.onended = () => { pop.disconnect(); popGain.disconnect(); };
      osc.start(t); osc.stop(t + 0.15);
      pop.start(t + 0.03); pop.stop(t + 0.14);
      return;
    }
    if (kind === 'drip' || kind === 'bubble') {
      osc.type = 'sine';
      const isBubble = kind === 'bubble';
      const base = isBubble ? (240 + Math.random() * 180) : (780 + Math.random() * 240);
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * (isBubble ? 1.85 : 1.45), t + 0.055);
      gain.gain.setValueAtTime(isBubble ? 0.02 : 0.028, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.065);
      osc.connect(gain); gain.connect(this.sfxBus);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      osc.start(t); osc.stop(t + 0.07);
      return;
    }
    if (kind === 'place') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.08);
      gain.gain.setValueAtTime(0.045, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain); gain.connect(this.sfxBus);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      osc.start(t); osc.stop(t + 0.095);
      return;
    }
    if (kind === 'gram') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(980, t);
      osc.frequency.exponentialRampToValueAtTime(1320, t + 0.045);
      gain.gain.setValueAtTime(0.022, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.05);
      osc.connect(gain); gain.connect(this.sfxBus);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      osc.start(t); osc.stop(t + 0.055);
      return;
    }
    if (kind === 'bean') {
      osc.type = 'triangle';
      const pitch = 520 + Math.random() * 260;
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.45, t + 0.045);
      gain.gain.setValueAtTime(0.045, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(gain); gain.connect(this.sfxBus);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      osc.start(t); osc.stop(t + 0.055);
      return;
    }
    if (kind === 'rip') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(560, t + 0.11);
      gain.gain.setValueAtTime(0.04, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain); gain.connect(this.sfxBus);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      osc.start(t); osc.stop(t + 0.13);
      return;
    }
    if (kind === 'ting') {
      const osc2 = this.context.createOscillator(), gain2 = this.context.createGain();
      osc.type = 'sine';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(1760, t);
      osc2.frequency.setValueAtTime(3520, t);
      gain.gain.setValueAtTime(0.045, t);
      gain2.gain.setValueAtTime(0.02, t);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.95);
      gain2.gain.exponentialRampToValueAtTime(0.0005, t + 0.95);
      osc.connect(gain); gain.connect(this.sfxBus);
      osc2.connect(gain2); gain2.connect(this.sfxBus);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      osc2.onended = () => { osc2.disconnect(); gain2.disconnect(); };
      osc.start(t); osc.stop(t + 0.96);
      osc2.start(t); osc2.stop(t + 0.96);
      return;
    }
    osc.type = 'sine';
    osc.frequency.value = kind === 'grind' ? 160 : kind === 'money' ? 1320 : kind === 'heart' ? 880 : kind === 'hover' ? 620 : 440;
    gain.gain.setValueAtTime(kind === 'hover' ? .018 : .035, t);
    gain.gain.exponentialRampToValueAtTime(.001, t + .07);
    osc.connect(gain); gain.connect(this.sfxBus);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    osc.start(t); osc.stop(t + .08);
  }
  // Short vowel-like syllables follow the typewriter, without network or voice files.
  talk(character, speaker = 'narrator') {
    const ctx = this.context;
    if (!ctx || ctx.state !== 'running' || GameState.settings.dialogue === false || GameState.settings.dialogueVolume === 0 || !/[\p{L}\p{N}]/u.test(character)) return;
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
    gain.gain.exponentialRampToValueAtTime(0.56 * (GameState.settings.dialogueVolume ?? .50), t + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, t + .075);
    osc.connect(vowel); vowel.connect(gain); gain.connect(ctx.destination);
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
