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
    const { default: loadingMatcha } = await import('/src/scenes/loading_matcha.js');
    const { default: matcha } = await import('/src/scenes/matcha.js');
    const root = document.querySelector('#scene');
    const scenes = { minigame_menu: minigameMenu, loading_matcha: loadingMatcha, matcha };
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
  assert.equal(await page.evaluate(() => window.currentScene), 'loading_matcha');
  await page.waitForSelector('[data-minigame-play="true"]', { timeout: 6000 });
  assert.equal(await page.locator('[data-minigame-play="true"]').textContent(), 'Mulai Meracik Matcha');
  await page.locator('[data-minigame-play="true"]').click();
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

  // Memanaskan Air: press ON -> red glow appears & thermometer font is pure black
  const badgeColor = await page.locator('.coffee-thermo-badge').evaluate(el => getComputedStyle(el).color);
  assert.equal(badgeColor, 'rgb(0, 0, 0)', 'thermometer degree text color is black');
  await page.locator('.coffee-stove-power').click();
  await page.waitForSelector('.coffee-stove-glow.is-on', { timeout: 2000 });
  await page.waitForFunction(() => parseInt(document.querySelector('.coffee-thermo-badge')?.textContent || '0', 10) >= 25, { timeout: 5000 });
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_heat_2.png' });

  // Wait for 70-80° target zone -> green thermometer & Matikan kompor prompt
  await page.waitForFunction(() => parseInt(document.querySelector('.coffee-thermo-badge')?.textContent || '0', 10) >= 72, { timeout: 9000 });
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_heat_3.png' });

  // Turn OFF stove in 70-80° -> +10 love and smooth cattle arc into Larutkan Matcha (Langkah 3/4)
  await page.locator('.coffee-stove-power').click();
  await page.waitForSelector('.coffee-cattle.is-moving-to-dissolve', { timeout: 2000 });
  await page.waitForTimeout(350);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_heat_to_dissolve.png' });
  await page.waitForSelector('.matcha-kettle-pour', { timeout: 4000 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_dissolve_1_idle.png' });

  const loveAfterHeat = await page.evaluate(async () => (await import('/src/core/GameState.js')).GameState.love);
  assert.equal(loveAfterHeat, 10, 'Memanaskan Air grants +10 love');
  assert.ok((await page.locator('.coffee-step-pill').innerText()).includes('3/4'), 'step pill shows Langkah 3/4');

  // Fase 3 Sub-step 1: Pour 40ml hot water via slider, test pause on pull-down, then complete
  const waterTrack = await page.locator('.coffee-pour-track').boundingBox();
  await page.mouse.click(waterTrack.x + waterTrack.width / 2, waterTrack.y + waterTrack.height * 0.14);
  await page.waitForTimeout(550);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_dissolve_1_pour.png' });

  await page.mouse.click(waterTrack.x + waterTrack.width / 2, waterTrack.y + waterTrack.height * 0.94);
  await page.waitForTimeout(450);
  const pausedMl = await page.locator('.matcha-ml-meter span').textContent();
  await page.waitForTimeout(350);
  assert.equal(await page.locator('.matcha-ml-meter span').textContent(), pausedMl, 'lowering water slider stops pouring');

  await page.mouse.click(waterTrack.x + waterTrack.width / 2, waterTrack.y + waterTrack.height * 0.06);
  await page.waitForSelector('.matcha-topview', { timeout: 6000 });
  await page.waitForTimeout(560);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_dissolve_2_idle.png' });

  // Fase 3 Sub-step 2: Whisk ~15 rotations in circular motion on topview_bowl without showing 0/15 counting
  const initialWhiskLabel = await page.locator('.matcha-whisk-meter span').textContent();
  assert.equal(/\/\s*15/.test(initialWhiskLabel), false, 'matcha whisk label must not show 0/15 counter');
  const tvBox = await page.locator('.matcha-topview').boundingBox();
  const tvCx = tvBox.x + tvBox.width / 2;
  const tvCy = tvBox.y + tvBox.height / 2;
  const orbitR = tvBox.width * 0.24;
  await page.mouse.move(tvCx + orbitR, tvCy);
  await page.mouse.down();
  const totalSteps = 15 * 14 + 16;
  let capturedMid = false;
  let capturedFoam = false;
  for (let i = 1; i <= totalSteps; i++) {
    const theta = (i / 14) * Math.PI * 2;
    await page.mouse.move(tvCx + Math.cos(theta) * orbitR, tvCy + Math.sin(theta) * orbitR);
    if (!capturedMid && i === 100) {
      capturedMid = true;
      await page.waitForTimeout(40);
      const midWhiskLabel = await page.locator('.matcha-whisk-meter span').textContent();
      assert.equal(/\/\s*15|\d/.test(midWhiskLabel), false, 'mid whisk label shows no counter digits');
      await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_dissolve_2_mid.png' });
    }
    if (!capturedFoam && i === totalSteps) {
      capturedFoam = true;
      await page.waitForTimeout(60);
      await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_dissolve_2_foam.png' });
    }
  }
  await page.mouse.up();

  // Wait for transition to Sub-step 3: Saring matcha ke server
  await page.waitForSelector('.matcha-strain-bowl', { timeout: 5000 });
  await page.waitForTimeout(620);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_dissolve_3_idle.png' });

  const strainTrack = await page.locator('.coffee-pour-track').boundingBox();
  await page.mouse.click(strainTrack.x + strainTrack.width / 2, strainTrack.y + strainTrack.height * 0.08);
  await page.waitForTimeout(750);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_dissolve_3_pour.png' });

  await page.waitForSelector('.matcha-serve-server', { timeout: 6000 });
  await page.waitForTimeout(580);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_serve_1_idle.png' });

  const loveAfterDissolve = await page.evaluate(async () => (await import('/src/core/GameState.js')).GameState.love);
  assert.equal(loveAfterDissolve, 20, 'Larutkan Matcha grants +10 additional love (total 20)');
  assert.ok((await page.locator('.coffee-step-pill').innerText()).includes('4/4'), 'step pill shows Langkah 4/4');

  // Fase 4: Sajikan Matcha -> slide up to pour, stop in green zone (90-100%) for +15 hearts
  const serveTrack = await page.locator('.coffee-pour-track').boundingBox();
  await page.mouse.click(serveTrack.x + serveTrack.width / 2, serveTrack.y + serveTrack.height * 0.14);
  await page.waitForTimeout(650);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_serve_2_pour.png' });

  await page.waitForFunction(() => document.querySelector('.matcha-serve-meter .coffee-progress-fill')?.classList.contains('is-done'), { timeout: 6000 });
  await page.mouse.click(serveTrack.x + serveTrack.width / 2, serveTrack.y + serveTrack.height * 0.96);

  await page.waitForSelector('.matcha-done-actions', { timeout: 4000 });
  await page.waitForTimeout(450);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_serve_3_done.png' });

  const loveAfterServe = await page.evaluate(async () => (await import('/src/core/GameState.js')).GameState.love);
  assert.equal(loveAfterServe, 35, 'Sajikan Matcha grants +15 love (total 35)');

  // Verify over-pouring (>108%) spills in storyline mode and awards +0 hearts
  await page.evaluate(async () => {
    const { GameState } = await import('/src/core/GameState.js');
    delete GameState.flags.standaloneMinigame;
    GameState.love = 10;
    GameState.flags['matcha:1'] = { step: 7, temperature: 76, overheated: false, spilled: false, heatAwarded: true, dissolveAwarded: true, serveAwarded: false };
    const { default: matcha } = await import('/src/scenes/matcha.js');
    const root = document.querySelector('#scene');
    root.replaceChildren();
    matcha({ root, paused: false, go: () => {} }).enter();
  });
  await page.waitForSelector('.matcha-serve-server', { timeout: 3000 });
  const spillTrack = await page.locator('.coffee-pour-track').boundingBox();
  await page.mouse.click(spillTrack.x + spillTrack.width / 2, spillTrack.y + spillTrack.height * 0.05);
  await page.waitForSelector('.matcha-cup-spill.is-on', { timeout: 6000 });
  await page.waitForSelector('.matcha-done-actions', { timeout: 3000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/matcha_serve_spill.png' });
  assert.equal(await page.evaluate(async () => (await import('/src/core/GameState.js')).GameState.love), 10, 'Spilled matcha awards 0 hearts');
  assert.equal(await page.locator('.matcha-replay-btn').count(), 0, 'Storyline spill has no retry button');

  // Verify 100° overheat triggers 10s stabilization meter before transitioning to Larutkan Matcha
  await page.evaluate(async () => {
    const { GameState } = await import('/src/core/GameState.js');
    GameState.flags['matcha:1'] = { step: 3, temperature: 0, overheated: false, spilled: false, heatAwarded: false, dissolveAwarded: false, serveAwarded: false };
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
  await page.waitForSelector('.matcha-kettle-pour', { timeout: 14000 });

  // Verify done actions & return to minigame_menu from completed step 8
  await page.evaluate(async () => {
    const { GameState } = await import('/src/core/GameState.js');
    GameState.flags.standaloneMinigame = 'matcha';
    GameState.flags['matcha:1'] = { step: 8, temperature: 76, overheated: false, spilled: false, heatAwarded: true, dissolveAwarded: true, serveAwarded: true };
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
        scenes[name](manager).enter();
      }
    };
    manager.go('matcha');
  });
  await page.waitForSelector('.matcha-done-actions', { timeout: 3000 });
  await page.getByRole('button', { name: /Kembali/i }).click();
  assert.equal(await page.evaluate(() => window.currentScene), 'minigame_menu');

  // Verify Pilih Minuman (meracik_choice) enables Racik Matcha -> plays matcha -> advances storyline
  await page.evaluate(async () => {
    const { GameState } = await import('/src/core/GameState.js');
    delete GameState.flags.standaloneMinigame;
    GameState.money = 10000;
    GameState.love = 10;
    GameState.flags['matcha:1'] = { step: 7, temperature: 76, overheated: false, spilled: false, heatAwarded: true, dissolveAwarded: true, serveAwarded: false };
    const { default: meracikChoice } = await import('/src/scenes/meracik_choice.js');
    const { default: loadingMatcha } = await import('/src/scenes/loading_matcha.js');
    const { default: matcha } = await import('/src/scenes/matcha.js');
    const { default: storyMatcha } = await import('/src/scenes/story_matcha.js');
    const { default: storyCafeOtherAction } = await import('/src/scenes/story_cafe_other_action.js');
    const root = document.querySelector('#scene');
    const scenes = {
      meracik_choice: meracikChoice,
      loading_matcha: loadingMatcha,
      matcha,
      story_matcha: storyMatcha,
      story_cafe_other_action: storyCafeOtherAction
    };
    const manager = {
      root,
      paused: false,
      go(name) {
        window.currentScene = name;
        root.replaceChildren();
        if (scenes[name]) scenes[name](manager).enter();
      }
    };
    manager.go('meracik_choice');
  });
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/pilih_minuman_matcha.png' });
  await page.getByRole('button', { name: /Racik Matcha/i }).click();
  assert.equal(await page.evaluate(() => window.currentScene), 'loading_matcha');
  await page.waitForSelector('[data-minigame-play="true"]', { timeout: 6000 });
  assert.equal(await page.locator('[data-minigame-play="true"]').textContent(), 'Mulai Meracik Matcha');
  await page.locator('[data-minigame-play="true"]').click();
  assert.equal(await page.evaluate(() => window.currentScene), 'matcha');
  const storyTrack = await page.locator('.coffee-pour-track').boundingBox();
  await page.mouse.click(storyTrack.x + storyTrack.width / 2, storyTrack.y + storyTrack.height * 0.14);
  await page.waitForFunction(() => document.querySelector('.matcha-serve-meter .coffee-progress-fill')?.classList.contains('is-done'), { timeout: 6000 });
  await page.mouse.click(storyTrack.x + storyTrack.width / 2, storyTrack.y + storyTrack.height * 0.96);
  await page.waitForSelector('.matcha-done-actions', { timeout: 4000 });
  assert.equal(await page.evaluate(async () => (await import('/src/core/GameState.js')).GameState.money), 15000, 'Storyline Racik Matcha grants +5K money');
  await page.getByRole('button', { name: /Lanjut Nikmati Matcha/i }).click();
  assert.equal(await page.evaluate(() => window.currentScene), 'story_matcha');
  await page.waitForSelector('.dialog-box', { timeout: 3000 });
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/story_matcha_dialog.png' });
  for (let i = 0; i < 14; i++) {
    if (await page.evaluate(() => window.currentScene) === 'story_cafe_other_action') break;
    await page.locator('.dialog-box').click();
    await page.waitForTimeout(80);
  }
  assert.equal(await page.evaluate(() => window.currentScene), 'story_cafe_other_action');

  assert.deepEqual(errors, []);
  console.log('PASS: Matcha Fase 1-4 (+15 hearts), smooth cattle arc, story_matcha -> action, black thermo text, spill (+0 hearts), and 0 page errors');
} finally {
  await browser.close();
}
