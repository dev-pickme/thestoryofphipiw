import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
 const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
 page.on('pageerror', e => errors.push(e.message)); page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
 const click = name => page.getByRole('button', { name, exact: true }).click();
 const scene = name => page.waitForSelector('#scene[data-scene="' + name + '"]:not(.fade)');
 const state = () => page.evaluate(async () => (await import('/src/core/GameState.js')).GameState);
 async function clouds() {
  assert.equal(await page.locator('.menu-cloud').count(), 6);
  assert.ok((await page.locator('.background').getAttribute('src')).includes('main_background.png'));
  assert.ok(await page.locator('.menu-cloud').evaluateAll(nodes => nodes.every(n => n.complete && n.naturalWidth > 0)));
 }
 async function fixture(name) {
  await page.evaluate(async name => { const { initialState, update } = await import('/src/core/GameState.js'); const s = { ...initialState(), totalMonths: 6, scene: name }; update(s); localStorage.setItem('phipiw.save.v1', JSON.stringify(s)); }, name);
  await page.reload(); await click('Lanjutkan'); await scene(name);
 }
 await page.goto('http://127.0.0.1:5173'); await scene('start'); await clouds();
 const transform = await page.locator('.cloud-0').evaluate(n => getComputedStyle(n).transform); await page.waitForTimeout(300); assert.notEqual(await page.locator('.cloud-0').evaluate(n => getComputedStyle(n).transform), transform);
 await page.screenshot({ path: 'test-results/revision14-start.png' });
 await page.emulateMedia({ reducedMotion: 'reduce' }); assert.equal(await page.locator('.cloud-0').evaluate(n => getComputedStyle(n).animationName), 'none'); await page.emulateMedia({ reducedMotion: 'no-preference' });
 await click('Mulai Cerita'); await scene('select_character'); await clouds();
 await click('Bermain Sebagai Phi'); await scene('select_month'); await clouds(); await click('Pilih 1 Bulan'); await scene('main_menu'); await clouds();
 await click('Pengaturan'); assert.equal(await page.getByRole('button', { name: 'Menu Awal', exact: true }).count(), 0);
 assert.equal(await page.getByRole('slider', { name: 'Volume BGM' }).inputValue(), '60');
 assert.equal(await page.evaluate(async () => (await import('/src/core/Audio.js')).audio.tracks.get('bgm').volume), .60);
 for (const [name, slider] of [['Musik', 'Volume BGM'], ['Efek Suara', 'Volume SFX']]) {
  const range = page.getByRole('slider', { name: slider }); await range.fill('45');
  await page.getByRole('switch', { name, exact: true }).uncheck(); assert.equal(await range.isVisible(), false);
  await page.getByRole('switch', { name, exact: true }).check(); assert.equal(await range.inputValue(), '45'); assert.ok(await range.isVisible());
 }
 await click('Kembali'); await click('Mulai'); await scene('prologue_start');
 await page.getByRole('button', { name: 'Percepat', exact: true }).waitFor({ state: 'visible' }); await click('Percepat'); assert.equal((await state()).dialogIndex, 0);
 assert.ok(await page.getByRole('button', { name: 'Lanjutkan', exact: true }).isVisible());
 await page.getByRole('checkbox', { name: 'Otomatis' }).check(); await click('Pengaturan');
 assert.ok(await page.getByRole('button', { name: 'Menu Awal', exact: true }).isVisible());
 await page.waitForTimeout(3600); assert.equal((await state()).dialogIndex, 0); await click('Kembali');
 for (let i = 0; i < 100 && (await state()).dialogIndex !== 1; i++) await page.waitForTimeout(100);
 assert.equal((await state()).dialogIndex, 1);
 await page.getByRole('checkbox', { name: 'Otomatis' }).uncheck(); if (await page.locator('.dialog-next').innerText() === 'Percepat') await page.locator('.dialog-next').click(); await page.waitForTimeout(3700); assert.equal((await state()).dialogIndex, 1);
 await page.screenshot({ path: 'test-results/revision14-dialog.png' });
 await page.getByRole('checkbox', { name: 'Otomatis' }).focus(); await page.keyboard.press('Space'); assert.equal((await state()).dialogIndex, 1); assert.ok(await page.getByRole('checkbox', { name: 'Otomatis' }).isChecked());
 await page.getByRole('checkbox', { name: 'Otomatis' }).uncheck();
 await fixture('prologue_room');
 for (let i = 0; i < 4; i++) { await page.locator('.dialog-next').click(); await page.locator('.dialog-next').click(); }
 assert.match(await page.locator('.dialog-text').getAttribute('aria-label'), /PhiPiw/);
 await fixture('story_room'); await page.getByRole('checkbox', { name: 'Otomatis' }).check();
 await scene('minigame_selector'); assert.equal((await state()).scene, 'minigame_selector');
 await click('Pengaturan'); await page.getByRole('switch', { name: 'Musik', exact: true }).uncheck(); await click('Kembali');
 await page.reload(); await click('Lanjutkan'); await scene('minigame_selector'); await click('Pengaturan');
 assert.equal(await page.getByRole('slider', { name: 'Volume BGM' }).isVisible(), false);
 assert.deepEqual(errors, []);
 console.log('PASS revision 1.4: six clouds on four menus, motion/reduced motion, 60% BGM default, hidden sliders with retained volume, contextual menu button, Percepat/Lanjutkan, auto pause/off/scene progression, checkbox Space, PhiPiw introduction, persistence');
} finally { await browser.close(); }
