const assert=require('node:assert/strict'),{webkit,firefox,devices}=require('playwright');
const url=process.env.BASE_URL||'http://localhost:8000/';
(async()=>{
 for(const [name,type,options] of [['WebKit / iPhone simulado',webkit,{...devices['iPhone 15'],reducedMotion:'reduce'}],['Firefox / tela móvel',firefox,{viewport:{width:360,height:800},hasTouch:true,reducedMotion:'reduce'}]]){
  const browser=await type.launch({headless:true});
  try{
   const page=await browser.newPage(options),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(new URL('?lang=es',url).href,{waitUntil:'domcontentloaded'});
   await page.locator('#menuToggle').click();await page.locator('#navlinks a[href="#contato"]').click();
   await page.locator('#chatLauncher').click();await page.locator('#chatInput').fill('What programming language do you use for mobile apps?');await page.locator('#chatSend').click();
   assert.match(await page.locator('#chatLog .chat-bot').last().innerText(),/React Native.*JavaScript/);
   await page.locator('#chatPrivacy').click();assert(await page.locator('#privacyDialog').isVisible());await page.locator('#privacyDialog [data-close]').first().click();await page.locator('#chatClose').click();
   await page.locator('#prices [data-brief]').first().click();await page.locator('#briefGoal').fill('A simulated portfolio inquiry');await page.locator('#briefForm button[type=submit]').click();assert(await page.locator('#briefResult').isVisible());
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);assert.deepEqual(errors,[]);
   console.log('OK: '+name+' — menu, idioma, chat, privacidade, briefing e layout.');
  }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
