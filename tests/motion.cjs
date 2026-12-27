/* Mobile webview regression: actual canvas painting, lifecycle and user motion preferences. */
const assert=require('node:assert/strict'),{chromium,webkit,devices}=require('playwright');
const base=process.env.BASE_URL||'http://localhost:8000/';
const cases=[
 ['Android / Instagram-like Chromium',chromium,{viewport:{width:412,height:915},isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:'no-preference',userAgent:'Mozilla/5.0 (Linux; Android 15; SM-S938B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36 Instagram 370.0.0.0 Android'},false],
 ['iPhone / Instagram-like WebKit (Canvas 2D fallback)',webkit,{...devices['iPhone 15'],reducedMotion:'no-preference',userAgent:devices['iPhone 15'].userAgent+' Instagram 370.0.0.0'},true]
];
const canvasSelector='.world-globe[data-planet="mercury"] canvas';
const frame=page=>page.locator(canvasSelector).evaluate(c=>c.toDataURL());
async function assertRotation(page,previous){
 await page.waitForFunction(({selector,previous})=>document.querySelector(selector).toDataURL()!==previous,{selector:canvasSelector,previous},{timeout:15000,polling:250});
}
async function assertMeteor(page){
 await page.waitForFunction(()=>{
  const c=document.querySelector('#meteorCanvas');
  if(!c.width||!c.height||getComputedStyle(c).display==='none')return false;
  const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  for(let i=3;i<a.length;i+=4)if(a[i]>0)return true;
  return false;
 },null,{timeout:25000,polling:300});
}
(async()=>{
 for(const [name,type,options,fallback] of cases){
  const browser=await type.launch({headless:true});
  try{
   const page=await browser.newPage(options),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   if(fallback)await page.addInitScript(()=>{
    const getContext=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){return /webgl/i.test(kind)?null:getContext.call(this,kind,...args)};
   });
   await page.goto(new URL('?lang=pt-BR',base).href,{waitUntil:'domcontentloaded'});
   assert.equal(await page.locator('html').getAttribute('data-motion'),'orbit');
   await assertMeteor(page);
   await page.locator(canvasSelector).scrollIntoViewIfNeeded();
   await page.waitForFunction(selector=>document.querySelector(selector).classList.contains('is-ready'),canvasSelector,{timeout:20000});
   if(fallback)assert.equal(await page.locator(canvasSelector).getAttribute('data-renderer'),'canvas');
   await assertRotation(page,await frame(page));
   await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
   const frozen=await frame(page);
   await page.waitForTimeout(500);
   assert.equal(await frame(page),frozen,'Page hidden must suspend rotation');
   await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
   await assertRotation(page,frozen);
   await page.locator('#menuToggle').click();
   await page.locator('#motionSelect').selectOption('paused');
   await page.locator('#menuToggle').click();
   assert.equal(await page.locator('html').getAttribute('data-motion'),'paused');
   assert.equal(await page.locator('#meteorCanvas').evaluate(c=>getComputedStyle(c).display),'none');
   await page.waitForTimeout(400);
   const paused=await frame(page);
   await page.waitForTimeout(500);
   assert.equal(await frame(page),paused,'Explicit pause must not rotate');
   await page.locator('#menuToggle').click();
   await page.locator('#motionSelect').selectOption('orbit');
   await page.locator('#menuToggle').click();
   await page.locator(canvasSelector).scrollIntoViewIfNeeded();
   await assertRotation(page,paused);
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.reload({waitUntil:'domcontentloaded'});
   assert.equal(await page.locator('html').getAttribute('data-motion'),'calm');
   assert.deepEqual(errors,[]);
   console.log('OK: '+name+' — meteor painting, rotation, page restore, pause, accessibility.');
  }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
