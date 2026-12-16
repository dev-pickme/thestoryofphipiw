import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true});
try {
const page=await browser.newPage({viewport:{width:1920,height:1080}});
await page.goto('http://127.0.0.1:5173');
await page.evaluate(async()=>{const {GameState}=await import('/src/core/GameState.js'); GameState.scene='coffee';GameState.flags={};GameState.love=0; const {default:coffee}=await import('/src/scenes/coffee.js');const root=document.querySelector('#scene');root.replaceChildren();window.coffeeScene=coffee({root,paused:false,go:name=>window.destination=name});window.coffeeScene.enter();});
const step=()=>page.evaluate(async()=>(await import('/src/core/GameState.js')).GameState.flags['coffee:1'].step);
for(let i=0;i<5;i++){await page.locator('.coffee-object').last().focus(); if(i===3||i===4)await page.locator('.coffee-object').last().focus(); await page.keyboard.press('Enter');}
assert.equal(await step(),5);
await page.locator('.coffee-object').last().focus();for(let i=0;i<20;i++)await page.keyboard.press('ArrowRight');assert.equal(await step(),6);
await page.locator('.coffee-object').last().focus();await page.keyboard.down('Space');await page.waitForTimeout(2400);await page.keyboard.up('Space');assert.equal(await step(),7);
await page.getByRole('button',{name:'ON',exact:true}).click();await page.waitForTimeout(13000);await page.getByRole('button',{name:'OFF',exact:true}).click();assert.equal(await step(),8);
await page.locator('.coffee-object').last().focus();await page.keyboard.press('Enter');assert.equal(await step(),9);
await page.locator('.coffee-object').last().focus();await page.keyboard.press('ArrowRight');assert.equal(await step(),9);await page.waitForTimeout(10200);
for(let i=0;i<9;i++)await page.keyboard.press('ArrowRight');assert.equal(await step(),10);await page.waitForTimeout(5200);assert.equal(await step(),11);
await page.locator('.coffee-object').last().click();await page.locator('.coffee-slider').focus();await page.keyboard.press('End');assert.equal(await step(),13);
assert.equal(await page.evaluate(async()=>(await import('/src/core/GameState.js')).GameState.love),25);
await page.getByRole('button',{name:'Lanjut Ngopi Bareng'}).click();assert.equal(await page.evaluate(()=>window.destination),'story_coffee');
console.log('PASS: all coffee phases, overheating delay, +25 hearts, and continuation');
}finally{await browser.close();}
