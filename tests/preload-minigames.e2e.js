import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const SCRATCH = 'C:/Users/ghfrny/.gemini/antigravity/brain/f01aef9c-0eb7-40d5-bb52-e0a283605049/scratch';

async function checkVisibleBoundsNoOverlap(page, label) {
  const layout = await page.evaluate(() => {
    const pick = sel => {
      const el = document.querySelector(sel);
      if (!el || el.hidden || getComputedStyle(el).display === 'none') return null;
      const r = el.getBoundingClientRect();
      return { sel, top: r.top, bottom: r.bottom, left: r.left, right: r.right, w: r.width, h: r.height };
    };
    return {
      vw: window.innerWidth,
      vh: window.innerHeight,
      title: pick('.loading-title'),
      subtitle: pick('.loading-subtitle'),
      art: pick('.loading-art'),
      status: pick('.loading-status'),
      play: pick('[data-minigame-play="true"]')
    };
  });
  const items = [layout.title, layout.subtitle, layout.art, layout.status, layout.play].filter(Boolean);
  for (const item of items) {
    assert.ok(item.left >= -2 && item.right <= layout.vw + 2, `${label} ${item.sel} fits horizontally (${item.left}..${item.right} in ${layout.vw})`);
    assert.ok(item.top >= -2 && item.bottom <= layout.vh + 2, `${label} ${item.sel} fits vertically (${item.top}..${item.bottom} in ${layout.vh})`);
  }
  for (let i = 0; i < items.length - 1; i++) {
    assert.ok(items[i].bottom <= items[i + 1].top + 2, `${label} ${items[i].sel} (${items[i].bottom.toFixed(1)}) does not overlap ${items[i + 1].sel} (${items[i + 1].top.toFixed(1)})`);
  }
}

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  // 1. Desktop E2E + delayed load verification (Play button hidden until 100% loaded)
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));

  // Throttle one coffee asset briefly during preload so we can assert Play button is absent mid-load.
  let holdResolve;
  let throttledCoffee = false;
  await page.route('**/assets/gameplay/meracik/kopi/biji_kopi.png', async route => {
    if (throttledCoffee) {
      throttledCoffee = false;
      await new Promise(resolve => { holdResolve = resolve; });
    }
    await route.continue();
  });

  await page.goto('http://127.0.0.1:5173');
  await page.waitForSelector('.start-button, .menu-button', { timeout: 15000 });

  // Verify Racik Kopi: minigame_menu -> loading_coffee (clear images cache to test true async reload gate)
  await page.evaluate(async () => {
    const { images } = await import('/src/assets/manifest.js');
    delete images.biji_kopi;
    delete images.coffee_sachet_default;
    const { GameState } = await import('/src/core/GameState.js');
    GameState.scene = 'minigame_menu';
    const { save } = await import('/src/core/Save.js');
    save();
  });
  // Enter main_menu -> Minigame -> Racik Kopi via real app SceneManager
  await page.getByRole('button', { name: 'Mulai Cerita' }).click();
  await page.getByRole('button', { name: 'Bermain Sebagai Phi' }).click();
  await page.getByRole('button', { name: 'Pilih 6 Bulan' }).click();
  await page.getByRole('button', { name: 'Minigame' }).click();
  await page.waitForSelector('.minigame-menu-panel', { timeout: 5000 });

  // Clear biji_kopi from images & intercept network request
  await page.evaluate(async () => {
    const { images } = await import('/src/assets/manifest.js');
    delete images.biji_kopi;
  });
  throttledCoffee = true;

  await page.getByRole('button', { name: /Racik Kopi/i }).click();
  await page.waitForFunction(() => document.querySelector('#scene')?.dataset.scene === 'loading_coffee', { timeout: 5000 });
  await page.waitForTimeout(120);

  // Mid-loading: progress bar visible, Play Minigame button MUST NOT exist yet
  assert.equal(await page.locator('.loading-bar').isVisible(), true, 'loading progress bar visible while loading elements');
  assert.equal(await page.locator('[data-minigame-play="true"]').count(), 0, 'play button stays hidden before all elements finish loading');
  await page.screenshot({ path: `${SCRATCH}/preload_coffee_loading.png` });

  // Release withheld asset -> loading finishes -> Play button appears cleanly
  holdResolve?.();
  await page.waitForSelector('[data-minigame-play="true"]', { timeout: 8000 });
  assert.equal(await page.locator('.loading-bar').isVisible(), false, 'loading bar hides after 100% completion');
  assert.equal(await page.locator('[data-minigame-play="true"]').textContent(), 'Mulai Meracik Kopi');
  assert.ok((await page.locator('.loading-status').textContent()).includes('100%'));
  await checkVisibleBoundsNoOverlap(page, 'desktop loading_coffee');
  await page.screenshot({ path: `${SCRATCH}/preload_coffee_ready.png` });

  // Verify every coffee asset is cached cleanly in images
  const coffeeAllLoaded = await page.evaluate(async () => {
    const { MINIGAME_ASSETS, images } = await import('/src/assets/manifest.js');
    return MINIGAME_ASSETS.coffee.every(k => images[k] && images[k].complete && images[k].naturalWidth > 0);
  });
  assert.equal(coffeeAllLoaded, true, 'all coffee elements verified loaded with naturalWidth > 0');

  await page.locator('[data-minigame-play="true"]').click();
  await page.waitForFunction(() => document.querySelector('#scene')?.dataset.scene === 'coffee', { timeout: 5000 });

  // Check Racik Matcha via meracik_choice storyline route as well as minigame_menu
  await page.getByRole('button', { name: 'Menu Minigame' }).click().catch(() => {});
  await page.evaluate(async () => {
    const { initialState, update } = await import('/src/core/GameState.js');
    const s = initialState();
    s.character = 'male';
    s.money = 10000;
    s.scene = 'meracik_choice';
    update(s);
    localStorage.setItem('phipiw.save.v1', JSON.stringify(s));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Lanjutkan', exact: true }).click();
  await page.waitForSelector('.meracik-card', { timeout: 5000 });
  await page.getByRole('button', { name: /Racik Matcha/i }).click();
  await page.waitForFunction(() => document.querySelector('#scene')?.dataset.scene === 'loading_matcha', { timeout: 5000 });
  await page.waitForSelector('[data-minigame-play="true"]', { timeout: 8000 });
  assert.equal(await page.locator('[data-minigame-play="true"]').textContent(), 'Mulai Meracik Matcha');
  await checkVisibleBoundsNoOverlap(page, 'desktop loading_matcha');
  await page.screenshot({ path: `${SCRATCH}/preload_matcha_ready.png` });

  const matchaAllLoaded = await page.evaluate(async () => {
    const { MINIGAME_ASSETS, images } = await import('/src/assets/manifest.js');
    return MINIGAME_ASSETS.matcha.every(k => images[k] && images[k].complete && images[k].naturalWidth > 0);
  });
  assert.equal(matchaAllLoaded, true, 'all matcha elements verified loaded with naturalWidth > 0');

  await page.locator('[data-minigame-play="true"]').click();
  await page.waitForFunction(() => document.querySelector('#scene')?.dataset.scene === 'matcha', { timeout: 5000 });
  const domMatchaImgsLoaded = await page.locator('img').evaluateAll(list => list.every(n => n.complete && n.naturalWidth > 0));
  assert.equal(domMatchaImgsLoaded, true, 'every rendered matcha DOM image is loaded');

  // Check Lari Bersama loading_run via Main Menu -> Minigame -> Lari Bersama
  await page.evaluate(async () => {
    const { initialState, update } = await import('/src/core/GameState.js');
    const s = initialState();
    s.character = 'female';
    s.scene = 'prologue_start';
    update(s);
    localStorage.setItem('phipiw.save.v1', JSON.stringify(s));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Minigame', exact: true }).click();
  await page.getByRole('button', { name: /Lari Bersama/i }).click();
  await page.waitForFunction(() => document.querySelector('#scene')?.dataset.scene === 'loading_run', { timeout: 5000 });
  await page.waitForSelector('[data-minigame-play="true"]', { timeout: 10000 });
  assert.equal(await page.locator('[data-minigame-play="true"]').textContent(), 'Mulai Lari');
  await checkVisibleBoundsNoOverlap(page, 'desktop loading_run');
  await page.screenshot({ path: `${SCRATCH}/preload_run_ready.png` });

  const runAllLoaded = await page.evaluate(async () => {
    const { MINIGAME_ASSETS, images } = await import('/src/assets/manifest.js');
    return MINIGAME_ASSETS.run.every(k => images[k] && images[k].complete && images[k].naturalWidth > 0);
  });
  assert.equal(runAllLoaded, true, 'all run elements verified loaded with naturalWidth > 0');

  await page.locator('[data-minigame-play="true"]').click();
  await page.waitForFunction(() => document.querySelector('#scene')?.dataset.scene === 'minigame_run', { timeout: 5000 });

  // 2. Mobile Portrait layout check for loading_coffee & loading_matcha (390x844 touch)
  const mobilePortrait = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  mobilePortrait.on('pageerror', err => errors.push(err.message));
  await mobilePortrait.goto('http://127.0.0.1:5173');
  await mobilePortrait.waitForSelector('.start-button, .menu-button', { timeout: 15000 });
  await mobilePortrait.evaluate(async () => {
    const { initialState, update } = await import('/src/core/GameState.js');
    const s = initialState();
    s.character = 'male';
    s.scene = 'loading_matcha';
    update(s);
    localStorage.setItem('phipiw.save.v1', JSON.stringify(s));
  });
  await mobilePortrait.reload();
  await mobilePortrait.getByRole('button', { name: 'Lanjutkan', exact: true }).click();
  await mobilePortrait.waitForSelector('[data-minigame-play="true"]', { timeout: 8000 });
  await checkVisibleBoundsNoOverlap(mobilePortrait, 'mobile portrait loading_matcha');
  await mobilePortrait.screenshot({ path: `${SCRATCH}/preload_matcha_mobile_portrait.png` });
  await mobilePortrait.close();

  // 3. Mobile Landscape layout check for loading_coffee (844x390 touch)
  const mobileLand = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  mobileLand.on('pageerror', err => errors.push(err.message));
  await mobileLand.goto('http://127.0.0.1:5173');
  await mobileLand.waitForSelector('.start-button, .menu-button', { timeout: 15000 });
  await mobileLand.evaluate(async () => {
    const { initialState, update } = await import('/src/core/GameState.js');
    const s = initialState();
    s.character = 'male';
    s.scene = 'loading_coffee';
    update(s);
    localStorage.setItem('phipiw.save.v1', JSON.stringify(s));
  });
  await mobileLand.reload();
  await mobileLand.getByRole('button', { name: 'Lanjutkan', exact: true }).click();
  await mobileLand.waitForSelector('[data-minigame-play="true"]', { timeout: 8000 });
  await checkVisibleBoundsNoOverlap(mobileLand, 'mobile landscape loading_coffee');
  await mobileLand.screenshot({ path: `${SCRATCH}/preload_coffee_mobile_landscape.png` });
  await mobileLand.close();

  // 4. Retry recovery check: broken element blocks Play button and shows Coba Lagi; retry recovers cleanly
  const retryContext = await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' });
  const retryPage = await retryContext.newPage();
  retryPage.on('pageerror', err => errors.push(err.message));
  let failKompor = true;
  await retryPage.route(/kompor\.png\?fail=1/, async route => {
    if (failKompor) {
      failKompor = false;
      await route.abort();
      return;
    }
    await route.continue();
  });
  await retryPage.goto('http://127.0.0.1:5173');
  await retryPage.waitForSelector('.start-button, .menu .button', { timeout: 15000 });
  await retryPage.evaluate(async () => {
    const { initialState, update } = await import('/src/core/GameState.js');
    const s = initialState();
    s.scene = 'loading_coffee';
    update(s);
    localStorage.setItem('phipiw.save.v1', JSON.stringify(s));
  });
  await retryPage.reload();
  await retryPage.getByRole('button', { name: 'Lanjutkan', exact: true }).waitFor({ timeout: 15000 });
  await retryPage.waitForFunction(async () => {
    const { images } = await import('/src/assets/manifest.js');
    return Boolean(images.kompor);
  }, { timeout: 10000 });
  await retryPage.evaluate(async () => {
    const { manifest, images } = await import('/src/assets/manifest.js');
    delete images.kompor;
    manifest.kompor = './assets/gameplay/meracik/kopi/kompor.png?fail=1';
  });
  await retryPage.getByRole('button', { name: 'Lanjutkan', exact: true }).click();
  await retryPage.waitForSelector('.minigame-retry-btn', { timeout: 8000 });
  assert.equal(await retryPage.locator('[data-minigame-play="true"]').count(), 0, 'failed element prevents Play button from appearing');
  await retryPage.locator('.minigame-retry-btn').click();
  await retryPage.waitForSelector('[data-minigame-play="true"]', { timeout: 8000 });
  assert.equal(await retryPage.locator('[data-minigame-play="true"]').textContent(), 'Mulai Meracik Kopi');
  await retryContext.close();

  assert.deepEqual(errors, []);
  console.log('PASS: per-minigame preload verified (run, coffee, matcha), Play button gated until 100%, desktop + mobile portrait + mobile landscape overlap-free, 0 page errors');
} finally {
  await browser.close();
}
