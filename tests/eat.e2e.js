import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const SCRATCH = 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));

  await page.goto('http://127.0.0.1:5173');
  await page.waitForSelector('.start-button, .menu .button', { timeout: 15000 });

  // Masuk ke Minigame Menu -> Makan Bersama -> Preload -> Mulai Makan Bersama
  await page.getByRole('button', { name: 'Mulai Cerita' }).click();
  await page.getByRole('button', { name: 'Bermain Sebagai Phi' }).click();
  await page.getByRole('button', { name: 'Pilih 6 Bulan' }).click();
  await page.getByRole('button', { name: 'Minigame' }).click();
  await page.waitForSelector('.minigame-menu-panel', { timeout: 5000 });

  const eatBtn = page.getByRole('button', { name: /Makan Bersama/i });
  assert.equal(await eatBtn.isDisabled(), false, 'Makan Bersama enabled in Minigame Menu');
  await eatBtn.click();

  await page.waitForFunction(() => document.querySelector('#scene')?.dataset.scene === 'loading_eat', { timeout: 5000 });
  await page.waitForSelector('[data-minigame-play="true"]', { timeout: 8000 });
  assert.equal(await page.locator('[data-minigame-play="true"]').textContent(), 'Mulai Makan Bersama');
  await page.locator('[data-minigame-play="true"]').click();

  await page.waitForFunction(() => document.querySelector('#scene')?.dataset.scene === 'eat', { timeout: 5000 });
  await page.waitForSelector('.eat-board', { timeout: 5000 });
  assert.equal(await page.locator('.eat-lane').count(), 3, 'has 3 conveyor lanes/columns');
  assert.equal(await page.locator('.eat-zone').count(), 1, 'has center pick zone');

  // Tunggu sushi pertama muncul di luar zona -> klik awal harus menolak (Belum pas!) & tidak menambah hati
  await page.waitForSelector('.eat-plate.is-sushi:not(.is-in-zone)', { timeout: 6000 });
  const missBox = await page.locator('.eat-plate.is-sushi:not(.is-in-zone)').first().boundingBox();
  if (missBox) await page.mouse.click(missBox.x + missBox.width / 2, missBox.y + missBox.height / 2);
  assert.ok((await page.locator('.eat-love-stat').textContent()).includes('0'), 'clicking sushi outside zone awards 0 hearts');

  // Uji gameplay real-time sampai semua 20 sajian selesai (ambil sushi +5 saat in-zone, uji 1 wasabi -2, hindari wasabi lain)
  let capturedShot = false;
  let testedWasabiTrap = false;
  let sushiGrabbed = 0;
  let wasabiGrabbed = 0;
  const deadline = Date.now() + 50000;

  while (Date.now() < deadline) {
    if (await page.locator('.eat-result-box').count()) break;

    if (!capturedShot && await page.locator('.eat-plate.is-in-zone').count()) {
      capturedShot = true;
      await page.screenshot({ path: `${SCRATCH}/eat_gameplay.png` });
    }

    const inZoneSushi = page.locator('.eat-plate.is-sushi.is-in-zone');
    if (await inZoneSushi.count()) {
      const box = await inZoneSushi.first().boundingBox().catch(() => null);
      if (box) {
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2).catch(() => {});
        sushiGrabbed++;
      }
    }

    if (!testedWasabiTrap) {
      const wasabi = page.locator('.eat-plate.is-wasabi.is-in-zone');
      if (await wasabi.count()) {
        const wBox = await wasabi.first().boundingBox().catch(() => null);
        if (wBox) {
          testedWasabiTrap = true;
          await page.mouse.click(wBox.x + wBox.width / 2, wBox.y + wBox.height / 2).catch(() => {});
          wasabiGrabbed++;
        }
      }
    }

    await page.waitForTimeout(70);
  }

  await page.waitForSelector('.eat-result-box', { timeout: 6000 });
  await page.screenshot({ path: `${SCRATCH}/eat_summary.png` });

  const summaryText = await page.locator('.eat-result-box').innerText();
  assert.ok(summaryText.includes('20/20'), 'summary shows all 20 sajian completed: ' + summaryText);
  assert.ok(sushiGrabbed > 0, 'grabbed sushi in center zone');
  assert.equal(wasabiGrabbed, 1, 'tested 1 wasabi trap (-2 hearts)');

  const eatState = await page.evaluate(async () => {
    const { GameState } = await import('/src/core/GameState.js');
    return GameState.flags['eat:' + GameState.currentMonth];
  });
  assert.equal(eatState.resolved, 20);
  assert.equal(eatState.roundLove, eatState.sushiTaken * 5 - eatState.wasabiHit * 2, 'round love matches +5 sushi / -2 wasabi');
  assert.ok(eatState.wasabiHit >= 1);

  // Storyline mode check: minigame_selector enables Makan Bersama -> rewards GameState.love -> story_eat -> story_cafe_other_action
  await page.evaluate(async () => {
    const { initialState, update } = await import('/src/core/GameState.js');
    const s = initialState();
    s.character = 'female';
    s.love = 10;
    s.scene = 'minigame_selector';
    update(s);
    localStorage.setItem('phipiw.save.v1', JSON.stringify(s));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Lanjutkan', exact: true }).click();
  await page.waitForSelector('.activity-eat', { timeout: 5000 });
  assert.equal(await page.locator('.activity-eat').isDisabled(), false, 'Makan Bersama enabled in storyline selector');
  await page.locator('.activity-eat').click();
  await page.waitForSelector('[data-minigame-play="true"]', { timeout: 8000 });
  await page.locator('[data-minigame-play="true"]').click();
  await page.waitForFunction(() => document.querySelector('#scene')?.dataset.scene === 'eat', { timeout: 5000 });

  // Wait for first sushi to enter middle zone and tap its center live
  await page.waitForSelector('.eat-plate.is-sushi.is-in-zone', { timeout: 8000 });
  const storyBox = await page.locator('.eat-plate.is-sushi.is-in-zone').first().boundingBox();
  assert.ok(storyBox, 'sushi bounding box available');
  await page.mouse.click(storyBox.x + storyBox.width / 2, storyBox.y + storyBox.height / 2);
  await page.waitForTimeout(150);
  const storyLove = await page.evaluate(async () => (await import('/src/core/GameState.js')).GameState.love);
  assert.equal(storyLove, 15, 'storyline sushi grab adds +5 love to GameState.love');

  // Mobile portrait layout check for eat
  const mob = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  mob.on('pageerror', err => errors.push(err.message));
  await mob.goto('http://127.0.0.1:5173');
  await mob.waitForSelector('.start-button, .menu .button', { timeout: 15000 });
  await mob.evaluate(async () => {
    const { initialState, update } = await import('/src/core/GameState.js');
    const s = initialState();
    s.scene = 'eat';
    update(s);
    localStorage.setItem('phipiw.save.v1', JSON.stringify(s));
  });
  await mob.reload();
  await mob.getByRole('button', { name: 'Lanjutkan', exact: true }).click();
  await mob.waitForSelector('.eat-board', { timeout: 6000 });
  await mob.waitForTimeout(450);
  await mob.screenshot({ path: `${SCRATCH}/eat_mobile_portrait.png` });
  await mob.close();

  assert.deepEqual(errors, []);
  console.log('PASS: Makan Bersama MVP (20 sajian, 3 lanes left/right, center zone, +5 sushi, -2 wasabi, preload gate, storyline & mobile)');
} finally {
  await browser.close();
}
