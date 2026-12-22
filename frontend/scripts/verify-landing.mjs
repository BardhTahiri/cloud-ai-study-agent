import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4179');
 for(const width of [1440,1024,768,390,320]) {await page.setViewportSize({width,height:1000});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`overflow at ${width}`);}
 await page.setViewportSize({width:1440,height:1000});
 await page.locator('.arrival-actions a').click();
 await page.evaluate(()=>{const s=document.querySelector('.cloud-journey');window.scrollTo(0,s.offsetTop+(s.offsetHeight-innerHeight)*.95);});
 await page.waitForTimeout(500);assert.equal(await page.locator('#journey-step-2').getAttribute('aria-pressed'),'true');
 assert(await page.locator('.journey-sticky').evaluate(e=>Math.abs(e.getBoundingClientRect().top)<2),'sticky stage stays in view');
 await page.screenshot({path:'.impeccable/review/landing/journey-complete.png'});
 await page.locator('#journey-step-0').click();assert.equal(await page.locator('#journey-step-0').getAttribute('aria-pressed'),'true');
 await page.setViewportSize({width:390,height:844});await page.locator('#journey-step-2').click();await page.mouse.wheel(0,100);await page.waitForTimeout(100);assert.equal(await page.locator('#journey-step-2').getAttribute('aria-pressed'),'true');
 await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:1440,height:1000});await page.reload();await page.locator('.arrival-actions a').click();await page.locator('#journey-step-1').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('#journey-step-1').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('.journey-sticky').evaluate(e=>getComputedStyle(e).position),'relative');
 await page.setViewportSize({width:390,height:844});
 await page.getByRole("button",{name:"Page sections"}).click();
 await page.getByRole("link",{name:"Sources",exact:true}).click();
 await page.waitForURL("**/#sample-source");
 await page.getByRole("button",{name:"Next sample page"}).click();
 assert.equal(await page.locator(".source-sheet header span").textContent(),"Page 3");
 await page.locator("#try-quiz").click();
 await page.locator("#sample-quiz").getByText("Scaling with demand").click();
 assert.match(await page.locator("#sample-quiz [role=status]").innerText(),/Correct/);
 await page.keyboard.press("Escape");
 assert.equal(await page.locator("#sample-quiz").count(),0);
 assert.deepEqual(errors,[]);console.log('PASS: landing overflow at five widths; sticky scroll reaches final stage; replay; mobile manual stage persists; reduced-motion keyboard controls; no JS errors.');
} finally {await browser.close();}
