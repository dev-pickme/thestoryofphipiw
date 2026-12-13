import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
try {
 const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
 page.on('pageerror', e => errors.push(e.message));
 const scene = name => page.waitForSelector('#scene[data-scene="' + name + '"]:not(.fade)');
 const click = name => page.getByRole('button', { name, exact: true }).click();
 await page.goto('http://127.0.0.1:5173'); await click('Mulai Cerita'); await click('Bermain Sebagai Phi'); await scene('select_month');
 assert.deepEqual(await page.locator('#scene button').allTextContents(), ['Pilih 1 Bulan', 'Pilih 6 Bulan', 'Pilih 12 Bulan']);
 await page.screenshot({ path: 'test-results/select_month.png', animations: 'disabled' });
 await click('Pilih 1 Bulan'); await click('Mulai'); await scene('prologue_start');
 // Tap to reveal then advance narration into the first character dialogue.
 while (await page.locator('#scene').getAttribute('data-scene') !== 'prologue_room') {
  const next = page.getByRole('button', { name: 'Lanjutkan', exact: true });
  if (await next.count()) await page.locator('#scene').click({position:{x:20,y:100}});
  await page.waitForTimeout(200);
 }
 await scene('prologue_room');
 await page.evaluate(async () => {
  const { audio } = await import('/src/core/Audio.js');
  const analyser = audio.context.createAnalyser(); analyser.fftSize = 256;
  window.dialogAudioProbe = { analyser, speakers: [], tones: 0 };
  const original = audio.talk.bind(audio);
  audio.talk = (char, voice) => {
   original(char, voice);
   for (const tone of audio.dialogueVoices) { if (!tone.observed) { tone.observed = true; tone.gain.connect(analyser); window.dialogAudioProbe.tones++; window.dialogAudioProbe.speakers.push(voice); } }
  };
 });
 await page.waitForFunction(() => {
  const values = new Float32Array(256);
  window.dialogAudioProbe.analyser.getFloatTimeDomainData(values);
  return values.some(v => Math.abs(v) > .00001);
 });
 assert.ok(await page.evaluate(() => window.dialogAudioProbe.speakers.includes('male')));
 await click('Pengaturan'); await page.waitForTimeout(100);
 const pausedCount = await page.evaluate(() => window.dialogAudioProbe.tones);
 await page.waitForTimeout(250);
 assert.equal(await page.evaluate(() => window.dialogAudioProbe.tones), pausedCount);
 assert.equal(await page.evaluate(async () => (await import('/src/core/Audio.js')).audio.dialogueVoices.size), 0);
 await page.getByRole('switch', { name: 'Efek Suara' }).uncheck(); await click('Kembali'); await page.waitForTimeout(250);
 assert.equal(await page.evaluate(() => window.dialogAudioProbe.tones), pausedCount);
 await click('Pengaturan'); await page.getByRole('switch', { name: 'Efek Suara' }).check(); await click('Kembali');
 await page.locator('#scene').click({position:{x:20,y:100}}); await page.waitForTimeout(100);
 assert.equal(await page.evaluate(async () => (await import('/src/core/Audio.js')).audio.dialogueVoices.size), 0);
 await page.locator('#scene').click({position:{x:20,y:100}}); await page.waitForTimeout(200);
 assert.ok(await page.evaluate(() => window.dialogAudioProbe.speakers.includes('female')));
 await click('Pengaturan'); await click('Menu Awal'); await scene('main_menu'); await page.waitForTimeout(100);
 assert.equal(await page.evaluate(async () => (await import('/src/core/Audio.js')).audio.dialogueVoices.size), 0);
 // Reach the actual ending screen from a valid final-month loading checkpoint.
 await page.evaluate(async () => {
  const { initialState, update } = await import('/src/core/GameState.js');
  const s = initialState(); Object.assign(s, { totalMonths: 1, currentMonth: 1, love: 57, scene: 'pulang_loading' }); s.flags['action:1'] = 'PULANG';
  update(s); localStorage.setItem('phipiw.save.v1', JSON.stringify(s));
 });
 await page.reload(); await click('Lanjutkan'); await scene('ending');
 const ending = await page.locator('.ending-story').innerText(); assert.match(ending, /pacaran/); assert.match(ending, /jenjang pernikahan/);
 await page.screenshot({ path: 'test-results/happy-ending-updated.png', animations: 'disabled' });
 assert.deepEqual(errors, []);
 console.log('PASS duration options 1/6/12; audible dialogue waveform; male/female voices; pause, SFX mute, reveal/scene cleanup; updated Happy Ending');
} finally { await browser.close(); }

