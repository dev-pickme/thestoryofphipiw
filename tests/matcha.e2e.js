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

  // Step 0: click lid to open tin
  await page.locator('.matcha-lid').click();
  await page.waitForTimeout(850);
  await page.waitForSelector('.matcha-tin-pour', { timeout: 3000 });
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_2.png' });

  // Step 1: test slider pouring & stopping when pulled down
  const track = await page.locator('.coffee-pour-track').boundingBox();
  await page.mouse.click(track.x + track.width / 2, track.y + track.height * 0.12);
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_3.png' });

  await page.mouse.click(track.x + track.width / 2, track.y + track.height * 0.95);
  await page.waitForTimeout(950);
  const pausedProgress = await page.locator('.coffee-progress-fill').evaluate(el => el.style.getPropertyValue('--progress'));
  assert.ok(Number(pausedProgress) > 0, 'matcha powder started filling bowl');
  await page.waitForTimeout(450);
  const afterPause = await page.locator('.coffee-progress-fill').evaluate(el => el.style.getPropertyValue('--progress'));
  assert.equal(afterPause, pausedProgress, 'lowering slider stops matcha powder spill');

  // Slide to top to finish pouring
  await page.mouse.click(track.x + track.width / 2, track.y + track.height * 0.08);
  await page.waitForSelector('.matcha-done-actions', { timeout: 6000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_4.png' });

  // Verify replay resets to step 0 and back returns to minigame_menu
  await page.getByRole('button', { name: 'Main Lagi' }).click();
  await page.waitForSelector('.matcha-lid', { timeout: 3000 });
  await page.locator('.matcha-lid').click();
  await page.waitForSelector('.coffee-pour-track', { timeout: 3000 });
  const t2 = await page.locator('.coffee-pour-track').boundingBox();
  await page.mouse.click(t2.x + t2.width / 2, t2.y + t2.height * 0.08);
  await page.waitForSelector('.matcha-done-actions', { timeout: 6000 });
  await page.getByRole('button', { name: 'Kembali ke Menu Minigame' }).click();
  assert.equal(await page.evaluate(() => window.currentScene), 'minigame_menu');

  // Quick smoke check on coffee.js shared slider import
  await page.evaluate(async () => {
    const { GameState } = await import('/src/core/GameState.js');
    GameState.flags = { standaloneMinigame: 'coffee' };
    const { default: coffee } = await import('/src/scenes/coffee.js');
    const root = document.querySelector('#scene');
    root.replaceChildren();
    coffee({ root, paused: false, go: () => {} }).enter();
  });
  await page.locator('.coffee-sachet-wrap').click();
  await page.waitForSelector('.coffee-pour-track', { timeout: 3000 });

  assert.deepEqual(errors, []);
  console.log('PASS: Matcha Fase 1 (open lid, smooth slider, bowl fill, replay, menu return, coffee smoke) with 0 page errors');
} finally {
  await browser.close();
}
