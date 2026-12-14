import test from 'node:test';
import assert from 'node:assert/strict';
import { audio } from '../src/core/Audio.js';
import { SCENE_MUSIC } from '../src/core/Music.js';

test('loading and salary scenes stop and rewind music without retaining an active track', () => {
 for (const scene of ['loading_work', 'loading_run', 'nongkrong_loading', 'nonton_loading', 'pulang_loading', 'gajian']) {
  let paused = 0;
  const track = { currentTime: 30, pause() { paused++; } };
  audio.tracks = new Map([['public', track], ['bgm', track]]); audio.activeMusic = 'public';
  audio.forScene(scene);
  assert.equal(paused, 1); assert.equal(track.currentTime, 0);
  assert.equal(audio.activeMusic, null); assert.equal(audio.tracks.has('bgm'), false);
  audio.sync(); // Settings/unlock cannot restart a track while this scene is silent.
 }
 audio.tracks.clear();
 assert.equal(SCENE_MUSIC.loading_run, undefined);
 assert.equal(SCENE_MUSIC.minigame_running, 'minigame_run');
});
