import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
 const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
 page.on('pageerror', e => errors.push(e.message)); page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
 const click = name => page.getByRole('button', { name, exact: true }).click();
 const scene = name => page.waitForSelector('#scene[data-scene="' + name + '"]:not(.fade)');
 async function fixture(name, patch = {}) {
  await page.evaluate(async ({ name, patch }) => { const { initialState, update } = await import('/src/core/GameState.js'); const s = { ...initialState(), totalMonths: 12, scene: name, ...patch }; update(s); localStorage.setItem('phipiw.save.v1', JSON.stringify(s)); }, { name, patch });
  await page.reload(); await click('Lanjutkan'); await scene(name);
 }
 await page.goto('http://127.0.0.1:5173'); await click('Mulai Cerita'); await scene('select_character');
 await page.waitForFunction(async () => (await import('/src/core/Audio.js')).audio.tracks.get('bgm')?.currentTime > .2);
 const before = await page.evaluate(async () => (await import('/src/core/Audio.js')).audio.tracks.get('bgm').currentTime);
 await click('Bermain Sebagai Phi'); await scene('select_month');
 assert.ok(await page.evaluate(async () => (await import('/src/core/Audio.js')).audio.tracks.get('bgm').currentTime) >= before);
 await click('Pilih 12 Bulan'); await click('Mulai'); await scene('prologue_start');
 assert.equal(await page.evaluate(async () => (await import('/src/core/Audio.js')).audio.activeMusic), 'prologue');
 for (const [name, track] of [['story_stasiun','public'], ['story_room','story_private'], ['minigame_run','minigame_run']]) {
  await fixture(name, { currentMonth: 7 });
  await page.waitForFunction(async track => { const a = (await import('/src/core/Audio.js')).audio; return a.activeMusic === track && a.tracks.get('bgm').currentTime > .1 && !a.tracks.get('bgm').paused; }, track);
  if (name === 'story_stasiun') assert.ok(await page.locator('#scene img').evaluateAll(nodes => nodes.some(n => n.src.includes('stasiun_night.png') && n.naturalWidth > 0)));
 }
 const pose = await page.locator('.runner:not(.shadow)').getAttribute('style');
 await page.keyboard.press('Space'); await page.waitForTimeout(150); assert.equal(await page.locator('.runner:not(.shadow)').getAttribute('style'), pose);
 await click('Pengaturan'); const count = await page.locator('.run-countdown').innerText(); await page.waitForTimeout(1100); assert.equal(await page.locator('.run-countdown').innerText(), count);
 await page.getByRole('slider', { name: 'Volume BGM' }).fill('20');
 assert.equal(await page.evaluate(async () => (await import('/src/core/Audio.js')).audio.tracks.get('bgm').volume), .2);
 await page.getByRole('switch', { name: 'Musik' }).uncheck(); assert.ok(await page.evaluate(async () => (await import('/src/core/Audio.js')).audio.tracks.get('bgm').paused));
 await page.getByRole('switch', { name: 'Musik' }).check(); await click('Kembali');
 await page.waitForSelector('.run-countdown', { state: 'detached' });
 assert.equal((await page.locator('.run-counter').innerText()).replace(/\s/g, ''), 'Kumpulkan0/30');
 const geometry = await page.locator('.run-instructions').evaluate(n => { const s = getComputedStyle(n); return { border: s.borderTopWidth, padding: s.padding, font: s.fontSize, color: s.backgroundColor }; });
 assert.deepEqual(geometry, { border: '3px', padding: '8px 30px', font: '24px', color: 'rgb(242, 232, 207)' });
 await page.screenshot({ path: 'test-results/revision13-runner.png' });
 await fixture('story_gbk_after_run', { currentMonth: 3, flags: { 'run:3': { hearts: 20, won: true, love: 50, streak: 3, multiplier: 2 } } });
 await page.keyboard.press('Space'); assert.match(await page.locator('.dialog-text').innerText(), /pelari kalcer/);
 await page.evaluate(async () => { const { audio } = await import('/src/core/Audio.js'); const { GameState } = await import('/src/core/GameState.js'); GameState.settings.sfxVolume = .4; audio.sync(); });
 await page.waitForFunction(async () => Math.abs((await import('/src/core/Audio.js')).audio.sfxBus.gain.value - 1) < .001);
 assert.deepEqual(errors, []); console.log('PASS revision 1.3: actual MP3 playback/continuity/volume/mute, night station, paused countdown/input guard, 30 hearts, Figma instruction styling, kalcer dialogue, SFX +150%');
} finally { await browser.close(); }
