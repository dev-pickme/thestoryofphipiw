import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));

  await page.goto('http://127.0.0.1:5173');
  await page.evaluate(async () => {
    const { GameState } = await import('/src/core/GameState.js');
    GameState.scene = 'coffee';
    GameState.flags = {};
    GameState.love = 0;
    const { default: coffee } = await import('/src/scenes/coffee.js');
    const root = document.querySelector('#scene');
    root.replaceChildren();
    window.coffeeScene = coffee({ root, paused: false, go: name => { window.destination = name; } });
    window.coffeeScene.enter();
  });

  const flag = () => page.evaluate(async () => (await import('/src/core/GameState.js')).GameState.flags['coffee:1']);
  const love = () => page.evaluate(async () => (await import('/src/core/GameState.js')).GameState.love);

  // Fase 1: open sachet, click slider smoothly, test stopping pour when moved down, then fill to 13.5 Gram
  await page.locator('.coffee-sachet-wrap').click();
  assert.equal((await flag()).step, 1);
  assert.equal(await page.locator('.coffee-gram-num').textContent(), '0');

  const trackBox = await page.locator('.coffee-pour-track').boundingBox();
  // Click slider near top (90%) -> pours beans
  await page.mouse.click(trackBox.x + trackBox.width / 2, trackBox.y + trackBox.height * 0.12);
  await page.waitForTimeout(550);
  // Pull slider down to bottom (5%) -> stops pouring immediately
  await page.mouse.click(trackBox.x + trackBox.width / 2, trackBox.y + trackBox.height * 0.95);
  await page.waitForTimeout(950);
  const pausedGrams = Number(await page.locator('.coffee-gram-num').textContent());
  assert.ok(pausedGrams > 0, 'beans landed while slider was high');
  await page.waitForTimeout(500);
  assert.equal(Number(await page.locator('.coffee-gram-num').textContent()), pausedGrams, 'lowering slider stops spill');

  // Slide back to top until 13.5 Gram reached
  await page.mouse.click(trackBox.x + trackBox.width / 2, trackBox.y + trackBox.height * 0.08);
  await page.waitForFunction(() => Number(document.querySelector('.coffee-gram-num')?.textContent) >= 5, { timeout: 6000 });
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/fase1_pouring.png' });
  await page.waitForFunction(() => document.querySelector('.coffee-gram-num')?.textContent === '13.5', { timeout: 6000 });
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/fase1_full.png' });
  await page.waitForTimeout(1300);
  assert.equal((await flag()).step, 2);
  assert.equal(await love(), 5);

  // Fase 2: drag tray, drag handle, rotate handle, hold Catch Cup 3s
  await page.locator('.coffee-tray-drag').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(800);
  assert.equal((await flag()).step, 3);

  await page.locator('.coffee-handle-hitbox').focus();
  await page.keyboard.press('Enter');
  assert.equal((await flag()).step, 4);

  await page.locator('.coffee-grind-hitbox').focus();
  for (let i = 0; i < 18; i++) await page.keyboard.press('ArrowRight');
  assert.equal((await flag()).step, 5);
  assert.equal(await love(), 10);

  await page.locator('.coffee-bottom-grinder').focus();
  await page.keyboard.down('Space');
  await page.waitForSelector('.coffee-bottom-grinder.is-detached', { timeout: 5000 });
  await page.keyboard.up('Space');
  await page.waitForSelector('.coffee-stove-power', { timeout: 5000 });
  assert.equal((await flag()).step, 6);
  assert.equal(await love(), 15);

  // Fase 3: heat to 80° and turn off (thermometer font is black)
  assert.equal(await page.locator('.coffee-thermo-badge').evaluate(el => getComputedStyle(el).color), 'rgb(0, 0, 0)', 'coffee thermometer font is black');
  await page.locator('.coffee-stove-power').click();
  await page.waitForFunction(() => document.querySelector('.coffee-thermo-badge')?.textContent === '80°', { timeout: 14000 });
  await page.locator('.coffee-stove-power').click();
  await page.waitForTimeout(1300);
  assert.equal((await flag()).step, 7);
  assert.equal(await love(), 20);

  // Fase 4: Blooming (real drag Catch Cup -> real drag catle -> pointer swirl on driper_standby -> wait 5s -> detach driper)
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/fase4_1.png' });
  const cupBox = await page.locator('.bloom-cup').boundingBox();
  const targetBox = await page.locator('.bloom-target').boundingBox();
  await page.mouse.move(cupBox.x + cupBox.width / 2, cupBox.y + cupBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(3000);
  assert.equal((await flag()).bloom, 1);

  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/fase4_2.png' });
  const cattleBox = await page.locator('.bloom-cattle').boundingBox();
  await page.mouse.move(cattleBox.x + cattleBox.width / 2, cattleBox.y + cattleBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(800);
  assert.equal((await flag()).bloom, 2);

  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/fase4_3.png' });
  const zoomBox = await page.locator('.bloom-zoom').boundingBox();
  const zcx = zoomBox.x + zoomBox.width / 2, zcy = zoomBox.y + zoomBox.height / 2;
  await page.mouse.move(zcx, zcy);
  await page.mouse.down();
  await page.waitForTimeout(80);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/fase4_pouring.png' });
  for (const r of [35, 75, 115, 145]) {
    for (let a = 0; a <= Math.PI * 2 + 0.4; a += 0.45) {
      await page.mouse.move(zcx + Math.cos(a) * r, zcy + Math.sin(a) * r);
    }
  }
  await page.mouse.up();
  await page.waitForTimeout(1600);
  assert.equal((await flag()).bloom, 3);

  await page.waitForTimeout(2500);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/fase4_5.png' });
  await page.waitForTimeout(3500);
  assert.equal((await flag()).bloom, 4);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/fase4_6.png' });

  await page.locator('.bloom-driper-hit').click();
  await page.waitForTimeout(1300);
  assert.equal((await flag()).step, 11);
  assert.equal(await love(), 25);

  // Fase 5: Sajikan Kopi (1:1 Figma, glass_empty slides in from right, smooth server pour stream)
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/fase5_1.png' });
  const serveTrack = await page.locator('.coffee-pour-track').boundingBox();
  await page.mouse.click(serveTrack.x + serveTrack.width / 2, serveTrack.y + serveTrack.height * 0.14);
  await page.waitForTimeout(550);
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/fase5_2.png' });
  // Pull slider down -> stream stops cleanly
  await page.mouse.click(serveTrack.x + serveTrack.width / 2, serveTrack.y + serveTrack.height * 0.95);
  await page.waitForTimeout(250);
  const streamActiveAfterStop = await page.locator('.serve-stream-svg.is-on').count();
  assert.equal(streamActiveAfterStop, 0, 'lowering serve slider stops coffee stream');

  // Slide back up to finish filling glass
  await page.mouse.click(serveTrack.x + serveTrack.width / 2, serveTrack.y + serveTrack.height * 0.08);
  await page.waitForSelector('.coffee-result-box', { timeout: 6000 });
  await page.screenshot({ path: 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch/fase5_3.png' });
  assert.equal((await flag()).step, 12);
  assert.equal(await love(), 45);

  await page.getByRole('button', { name: 'Lanjut Ngopi Bareng' }).click();
  assert.equal(await page.evaluate(() => window.destination), 'story_coffee');
  assert.deepEqual(errors, []);
  console.log('PASS: all 5 coffee phases, gramasi slider, blooming spout, sajikan_kopi 1:1, and 0 page errors');
} finally {
  await browser.close();
}
