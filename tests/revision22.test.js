import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { audio } from '../src/core/Audio.js';
import { SCENE_MUSIC } from '../src/core/Music.js';
import { manifest, MINIGAME_ASSETS } from '../src/assets/manifest.js';

test('loading and salary scenes stop and rewind music without retaining an active track', () => {
 for (const scene of ['loading_work', 'loading_run', 'loading_coffee', 'loading_matcha', 'loading_eat', 'nongkrong_loading', 'nonton_loading', 'pulang_loading', 'gajian']) {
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
 assert.equal(SCENE_MUSIC.loading_coffee, undefined);
 assert.equal(SCENE_MUSIC.loading_matcha, undefined);
 assert.equal(SCENE_MUSIC.loading_eat, undefined);
 assert.equal(SCENE_MUSIC.minigame_running, 'minigame_run');
 assert.equal(SCENE_MUSIC.eat, 'minigame_run');
});

test('every minigame preload manifest key exists and resolves to an existing public asset', () => {
 for (const [game, keys] of Object.entries(MINIGAME_ASSETS)) {
  assert.ok(Array.isArray(keys) && keys.length > 0, `${game} has preload keys`);
  for (const key of keys) {
   const url = manifest[key];
   assert.ok(url, `${game} manifest key "${key}" is defined`);
   const rel = url.replace(/^\.\//, '');
   const diskPath = path.resolve(process.cwd(), 'public', rel);
   assert.ok(fs.existsSync(diskPath), `${game} asset file exists: ${diskPath}`);
  }
 }
});
