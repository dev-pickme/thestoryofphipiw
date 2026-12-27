import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));

  await page.goto('http://127.0.0.1:5173');
  await page.waitForSelector('.start-button, .menu-button', { timeout: 15000 });

  // Launch Racik Matcha via minigame_menu
  await page.evaluate(async () => {
    const { GameState } = await import('/src/core/GameState.js');
    GameState.love = 0;
    const { default: minigameMenu } = await import('/src/scenes/minigame_menu.js');
    const { default: matcha } = await import('/src/scenes/matcha.js');
    const root = document.querySelector('#scene');
    const scenes = { minigame_menu: minigameMenu, matcha };
    const manager = {
      root,
      paused: false,
      go(name) {
        window.currentScene = name;
        root.replaceChildren();
        const s = scenes[name](manager);
        s.enter();
      }
    };
    manager.go('minigame_menu');
  });

  await page.getByRole('button', { name: /Racik Matcha/i }).click();
  assert.equal(await page.evaluate(() => window.currentScene), 'matcha');
  await page.waitForTimeout(550);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_1.png' });

  // Step 0 -> 1: click lid to open tin
  await page.locator('.matcha-lid').click();
  await page.waitForSelector('.matcha-tin-pour', { timeout: 3000 });

  // Step 1: test slider pouring & stopping when pulled down, then fill bowl
  const track = await page.locator('.coffee-pour-track').boundingBox();
  await page.mouse.click(track.x + track.width / 2, track.y + track.height * 0.12);
  await page.waitForTimeout(650);
  await page.mouse.click(track.x + track.width / 2, track.y + track.height * 0.95);
  await page.waitForTimeout(950);
  const pausedProgress = await page.locator('.coffee-progress-fill').evaluate(el => el.style.getPropertyValue('--progress'));
  assert.ok(Number(pausedProgress) > 0, 'matcha powder started filling bowl');
  await page.waitForTimeout(450);
  assert.equal(
    await page.locator('.coffee-progress-fill').evaluate(el => el.style.getPropertyValue('--progress')),
    pausedProgress,
    'lowering slider stops matcha powder spill'
  );

  await page.mouse.click(track.x + track.width / 2, track.y + track.height * 0.08);
  // Step 2 -> 3: wait for bowl shift into Memanaskan Air (Langkah 2/4)
  await page.waitForSelector('.coffee-stove-power', { timeout: 8000 });
  await page.waitForTimeout(550);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_heat_1.png' });

  // Memanaskan Air: press ON -> red glow appears
  await page.locator('.coffee-stove-power').click();
  await page.waitForSelector('.coffee-stove-glow.is-on', { timeout: 2000 });
  await page.waitForFunction(() => parseInt(document.querySelector('.coffee-thermo-badge')?.textContent || '0', 10) >= 25, { timeout: 5000 });
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_heat_2.png' });

  // Wait for 70-80° target zone -> green thermometer & Matikan kompor prompt
  await page.waitForFunction(() => parseInt(document.querySelector('.coffee-thermo-badge')?.textContent || '0', 10) >= 72, { timeout: 9000 });
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_heat_3.png' });

  // Turn OFF stove in 70-80° -> +5 love and Memanaskan Air complete
  await page.locator('.coffee-stove-power').click();
  await page.waitForSelector('.matcha-done-actions', { timeout: 3000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_heat_4.png' });

  const loveAfterHeat = await page.evaluate(async () => (await import('/src/core/GameState.js')).GameState.love);
  assert.equal(loveAfterHeat, 5, 'Memanaskan Air grants +5 love');

  // Verify 100° overheat triggers 10s stabilization meter before completing
  await page.evaluate(async () => {
    const { GameState } = await import('/src/core/GameState.js');
    GameState.flags['matcha:1'] = { step: 3, temperature: 0, overheated: false, heatAwarded: false };
    const { default: matcha } = await import('/src/scenes/matcha.js');
    const root = document.querySelector('#scene');
    root.replaceChildren();
    matcha({ root, paused: false, go: () => {} }).enter();
  });
  await page.locator('.coffee-stove-power').click();
  await page.waitForFunction(() => parseInt(document.querySelector('.coffee-thermo-badge')?.textContent || '0', 10) === 100, { timeout: 14000 });
  await page.locator('.coffee-stove-power').click();
  await page.waitForSelector('.matcha-cool-meter', { timeout: 2000 });
  const coolText = await page.locator('.matcha-cool-meter span').textContent();
  assert.ok(coolText.includes('80°'), 'overheat shows 10s 80° stabilization meter');
  await page.waitForSelector('.matcha-done-actions', { timeout: 13000 });

  // Return to minigame_menu via button
  await page.evaluate(async () => {
    const { GameState } = await import('/src/core/GameState.js');
    GameState.flags.standaloneMinigame = 'matcha';
  });
  await page.getByRole('button', { name: /Kembali/i }).click();

  assert.deepEqual(errors, []);
  console.log('PASS: Matcha Fase Persiapan & Memanaskan Air 1:1, +5 hearts, 100° 10s cooldown, and 0 page errors');
} finally {
  await browser.close();
}
