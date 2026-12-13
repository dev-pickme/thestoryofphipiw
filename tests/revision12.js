import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
 const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
 page.on('pageerror', e => errors.push(e.message));
 const click = name => page.getByRole('button', { name, exact: true }).click();
 const scene = name => page.waitForSelector('#scene[data-scene="' + name + '"]:not(.fade)');
 const state = () => page.evaluate(async () => (await import('/src/core/GameState.js')).GameState);
 async function fixture(name, patch = {}) {
  await page.evaluate(async ({ name, patch }) => { const { initialState, update } = await import('/src/core/GameState.js'); const s = { ...initialState(), totalMonths: 6, scene: name, ...patch }; update(s); localStorage.setItem('phipiw.save.v1', JSON.stringify(s)); }, { name, patch });
  await page.reload(); await click('Lanjutkan'); await scene(name);
 }
 async function finishDialog(target) {
  for (let i = 0; i < 30; i++) { if (await page.locator('#scene').getAttribute('data-scene') === target) return; await page.locator('#scene').click({ position: { x: 20, y: 100 } }); await page.waitForTimeout(150); }
  throw Error('Did not reach ' + target);
 }
 await page.goto('http://127.0.0.1:5173'); await click('Mulai Cerita'); await click('Bermain Sebagai Phi'); await scene('select_month');
 await page.keyboard.press('ArrowRight'); assert.equal(await page.locator(':focus').innerText(), 'Pilih 6 Bulan'); await page.keyboard.press('Enter'); await scene('main_menu'); assert.equal((await state()).totalMonths, 6);
 await fixture('gajian', { money: 12000 });
 const amount = (await state()).flags['salaryOffer:1']; assert.equal((await state()).money, 12000);
 await click('Ambil Gaji'); await page.waitForSelector('.salary-transfer'); assert.equal((await state()).money, 12000 + amount);
 assert.match(await page.locator('.salary-transfer').innerText(), new RegExp(amount.toLocaleString('id-ID').replaceAll('.', '\\.')));
 await page.screenshot({ path: 'test-results/salary-transfer.png' }); await scene('story_room'); assert.equal((await state()).money, 12000 + amount);
 await fixture('gajian', { money: 12000 + amount, flags: { 'salary:1': amount } }); await click('Ambil Gaji'); await scene('story_room'); assert.equal((await state()).money, 12000 + amount);
 assert.equal(await page.locator('.dialog-next').innerText(), 'Percepat');
 await page.keyboard.press('Space'); assert.equal(await page.locator('.dialog-next').isVisible(), true); assert.equal((await state()).dialogIndex, 0);
 await page.keyboard.press('Space'); assert.equal((await state()).dialogIndex, 1); assert.equal(await page.locator('.dialog-next').innerText(), 'Percepat');
 await click('Pengaturan'); await page.waitForSelector('.settings-menu');
 assert.equal(await page.locator('.settings-menu').evaluate(n => getComputedStyle(n).width), '1000px');
 for (const [label, value] of [['Volume BGM', '25'], ['Volume SFX', '40']]) { await page.getByRole('slider', { name: label }).fill(value); }
 assert.equal((await state()).settings.bgmVolume, .25); assert.equal((await state()).settings.sfxVolume, .4);
 await page.waitForFunction(async () => Math.abs((await import('/src/core/Audio.js')).audio.sfxBus.gain.value - 1) < .001);
 await page.screenshot({ path: 'test-results/setting_menu.png' }); await click('Kembali');
 const color = await page.locator('.fullscreen').evaluate(n => getComputedStyle(n).backgroundColor);
 await click('Layar penuh'); await page.waitForFunction(() => !!document.fullscreenElement); assert.equal(await page.locator('.fullscreen').evaluate(n => getComputedStyle(n).backgroundColor), color); await click('Keluar layar penuh');
 await page.reload(); await click('Lanjutkan'); await scene('story_room'); assert.equal((await state()).settings.sfxVolume, .4); assert.equal((await state()).settings.bgmVolume, .25);
 for (const action of ['nongkrong', 'nonton']) {
  await fixture(action + '_loading', { flags: { 'action:1': action.toUpperCase() } }); await scene('story_stasiun'); assert.equal((await state()).currentMonth, 1);
  await finishDialog('loading_work'); assert.equal((await state()).currentMonth, 2);
 }
 await fixture('minigame_run', { seed: 123, flags: {} }); await scene('story_injury');
 const fallen = await state(); assert.equal(fallen.flags['run:1'].fallen, true); assert.equal(fallen.flags.injuredUntilMonth, 2);
 await finishDialog('loading_work'); await scene('gajian'); await click('Ambil Gaji'); await scene('story_room'); await finishDialog('minigame_selector');
 assert.ok(await page.getByRole('button', { name: /Lari Bersama/ }).isDisabled());
 await page.reload(); await click('Lanjutkan'); await scene('minigame_selector'); assert.ok(await page.getByRole('button', { name: /Lari Bersama/ }).isDisabled());
 await fixture('minigame_selector', { currentMonth: 3, flags: { injuredUntilMonth: 2 } }); assert.ok(await page.getByRole('button', { name: /Lari Bersama/ }).isEnabled());
 assert.deepEqual(errors, []);
 console.log('PASS revision 1.2: keyboard menus, salary transfer/idempotency, dialogue reveal, settings sliders/persistence, fullscreen color, station routes, fall/recovery/unlock');
} finally { await browser.close(); }
