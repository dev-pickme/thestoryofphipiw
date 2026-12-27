import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
await page.goto('http://127.0.0.1:5173');await page.waitForSelector('.start-button, .menu-button');
await page.evaluate(async()=>{const {initialState,update}=await import('/src/core/GameState.js');const s=initialState();s.character='female';s.scene='minigame_run';update(s);localStorage.setItem('phipiw.save.v1',JSON.stringify(s));});
await page.reload();await page.getByRole('button',{name:'Lanjutkan',exact:true}).click();await page.waitForSelector('canvas');await page.waitForSelector('.run-countdown',{state:'detached'});await page.waitForTimeout(300);
await page.touchscreen.tap(400,220);await page.waitForTimeout(80);assert.ok((await page.locator('.runner:not(.shadow)').getAttribute('src')).includes('female_jump'));
await page.getByRole('button',{name:'Pengaturan',exact:true}).click();
const sfx=page.getByRole('switch',{name:'Efek Suara'});await sfx.uncheck();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('phipiw.settings.v1')).sfx),false);
await page.keyboard.press('Escape');
await page.getByRole('button',{name:'Layar penuh',exact:true}).click();await page.waitForTimeout(100);assert.ok(await page.evaluate(()=>!!document.fullscreenElement));
await page.getByRole('button',{name:'Keluar layar penuh',exact:true}).click();
await page.screenshot({path:'test-results/mobile-touch.png',animations:'disabled'});
await page.reload();await page.getByRole('button',{name:'Lanjutkan',exact:true}).click();await page.waitForSelector('canvas');await page.waitForSelector('.run-countdown',{state:'detached'});await page.getByRole('button',{name:'Pengaturan',exact:true}).click();assert.equal(await page.getByRole('switch',{name:'Efek Suara'}).isChecked(),false);
console.log('PASS touch jump, mobile landscape, fullscreen toggle, settings persistence');await browser.close();


