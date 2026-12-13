import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await context.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
await fs.mkdir('test-results', { recursive: true });
const click = name => page.getByRole('button', { name, exact: true }).click();
async function screenshot(name) { await page.evaluate(() => document.activeElement?.blur()); await page.screenshot({ path: 'test-results/' + name + '.png', animations: 'disabled' }); }
async function ready() { await page.waitForFunction(() => document.querySelector('#global button')); await page.waitForTimeout(180); }
async function state() { return page.evaluate(async () => (await import('/src/core/GameState.js')).GameState); }
async function scene(name) { await page.waitForFunction(n => document.querySelector('#scene').dataset.scene === n && !document.querySelector('#scene').classList.contains('fade'), name); await page.waitForTimeout(180); }
async function dialogs(until) {
 for (let i = 0; i < 80; i++) { if ((await state()).scene === until) return; await page.waitForFunction(() => !document.querySelector('#scene').classList.contains('fade')); const b = page.locator('.dialog-next'); if (await b.count()) { await page.locator('#scene').click({position:{x:20,y:100}}); await page.waitForTimeout(220); } else await page.waitForTimeout(200); }
 throw new Error('Dialog flow did not reach ' + until);
}
await page.goto('http://127.0.0.1:5173'); await ready(); await screenshot('start');
await click('Mulai Cerita'); await scene('select_character'); await screenshot('select_character');
await click('Bermain Sebagai Phi'); await scene('select_month'); await screenshot('select_month');
assert.deepEqual(await page.locator('.month-card button').allTextContents(), ['Pilih 1 Bulan', 'Pilih 6 Bulan', 'Pilih 12 Bulan']);
assert.equal(await page.getByRole('button', { name: 'Pilih 3 Bulan', exact: true }).count(), 0);
await click('Pilih 6 Bulan'); await scene('main_menu'); await screenshot('main_menu');
await click('Mulai'); await scene('prologue_start'); await screenshot('prologue_start');
await dialogs('prologue_room'); await screenshot('prologue_room');
await dialogs('minigame_running'); await page.waitForSelector('.run-countdown', { state: 'detached' });
await page.keyboard.down('Space'); await page.waitForTimeout(160); assert.ok((await page.locator('.runner:not(.shadow)').getAttribute('src')).includes('jump')); await page.keyboard.up('Space');
await screenshot('minigame_running');
await click('Pengaturan'); const before = await page.locator('.runner.shadow').getAttribute('style'); await page.waitForTimeout(350); assert.equal(await page.locator('.runner.shadow').getAttribute('style'), before); await screenshot('setting_menu'); await page.keyboard.press('Escape');
await page.waitForSelector('.result-love', { timeout: 40000 }); await screenshot('run_result'); await click('Lanjutkan Cerita');
await dialogs('loading_work'); await scene('gajian');
const salary = (await state()).money;
await screenshot('gajian'); await page.reload(); await ready(); await click('Lanjutkan'); await scene('gajian'); assert.equal((await state()).money, salary);
await click('Ambil Gaji'); await dialogs('minigame_selector'); await screenshot('minigame_selector');
assert.ok(await page.getByRole('button', { name: /Makan Bersama/ }).isDisabled());
await click('Engga dulu deh');
for (let month = 2; month <= 6; month++) { await scene('gajian'); assert.equal((await state()).currentMonth, month); await click('Ambil Gaji'); await dialogs('minigame_selector'); await click('Engga dulu deh'); }
await scene('ending'); await screenshot('ending'); assert.equal(await page.evaluate(() => localStorage.getItem('phipiw.save.v1')), null);
assert.equal(await page.locator('[data-ending]').getAttribute('data-ending'), 'kenal');
console.log('PASS natural start → prologue runner → 6 months → ending, save/load and pause');
const fixtures = ['prologue_gbk_first_meet','prologue_gbk_after_minigame','prologue_caffee','prologue_stasiun','story_room','story_gbk_after_run','story_other_action','loading_work','nongkrong_loading','nonton_loading','pulang_loading','minigame_run'];
for (const name of fixtures) {
 await page.evaluate(async name => { const { initialState, update } = await import('/src/core/GameState.js'); const s = initialState(); Object.assign(s, { scene: name, character: 'female', money: 80000, love: 25 }); s.flags['run:prologue'] = { hearts: 20, won: true, love: 25 }; update(s); localStorage.setItem('phipiw.save.v1', JSON.stringify(s)); }, name);
 await page.reload(); await ready(); await click('Lanjutkan'); await scene(name); await screenshot(name);
 if (name === 'story_other_action') { await page.getByRole('button', { name: /Nonton/ }).click(); await scene('nonton_loading'); assert.equal((await state()).money, 30000); assert.equal((await state()).love, 32); await page.reload(); await ready(); await click('Lanjutkan'); await scene('nonton_loading'); assert.equal((await state()).money, 30000); }
 if (name === 'minigame_run') { await page.waitForSelector('.run-countdown', { state: 'detached' }); await page.mouse.move(450, 350); await page.mouse.down(); await page.waitForTimeout(120); assert.ok((await page.locator('.runner:not(.shadow)').getAttribute('src')).includes('female_jump')); await page.mouse.up(); }
}
await page.evaluate(async () => { const { initialState, update } = await import('/src/core/GameState.js'); const s = initialState(); s.scene = 'story_other_action'; s.money = 0; update(s); localStorage.setItem('phipiw.save.v1', JSON.stringify(s)); });
await page.reload(); await ready(); await click('Lanjutkan'); await scene('story_other_action'); assert.ok(await page.getByRole('button', { name: /Nonton/ }).isDisabled()); assert.ok(await page.getByRole('button', { name: /Nongkrong/ }).isDisabled()); assert.ok(await page.getByRole('button', { name: /Pulang/ }).isEnabled());
await page.setViewportSize({ width: 390, height: 844 }); assert.ok(await page.locator('#rotate').isVisible()); await screenshot('portrait');
await page.setViewportSize({ width: 844, height: 390 }); assert.ok(!(await page.locator('#rotate').isVisible())); await screenshot('mobile_landscape');
const images = await page.locator('img').evaluateAll(nodes => nodes.filter(n => !n.hidden).map(n => ({ src: n.getAttribute('src'), loaded: n.complete && n.naturalWidth > 0 }))); assert.ok(images.every(i => i.loaded));
assert.deepEqual(errors, []);
console.log('PASS all scene fixtures, both character perspectives, purchases, disabled actions, responsive layout; no browser errors');
await fs.writeFile('test-results/report.json', JSON.stringify({ passed: true, errors, captures: await fs.readdir('test-results') }, null, 2));
await browser.close();

