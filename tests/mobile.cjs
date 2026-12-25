/* Responsive navigation and layout across narrow/large Android, iOS and tablet CSS viewports.
 * Synthetic viewports complement — not replace — a real device/browser/keyboard test.
 */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.BASE_URL||'http://localhost:8000/';
const widths=[[320,568],[360,800],[390,844],[412,915],[768,1024],[844,390]];
(async()=>{
 const b=await chromium.launch({headless:true});
 const errors=[];
 try{
  for(const [width,height] of widths){
   const page=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   page.on('pageerror',e=>errors.push(width+'x'+height+': '+e.message));
   await page.goto(new URL('?lang='+(['en','es','pt-BR'][widths.findIndex(v=>v[0]===width)%3]),url).href,{waitUntil:'domcontentloaded'});
   await page.locator('#chatLauncher').waitFor({state:'visible'});
   const layout=await page.evaluate(()=>{
    const rects=[...document.querySelectorAll('.header .brand,.header .actions,.hero h1,.hero .btn,.service,.case,.price-card,.contact-panel,.footer-nav,.footer-legal')].filter(el=>el.getClientRects().length).map(el=>({name:el.className||el.tagName,left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right}));
    return {width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,overflow:rects.filter(r=>r.left<-1||r.right>innerWidth+1)};
   });
   assert.equal(layout.scroll,layout.width,'Horizontal page scrolling at '+width);
   assert.deepEqual(layout.overflow,[],'Content outside the viewport '+width);
   await page.locator('#menuToggle').click();
   assert.equal(await page.locator('#menuToggle').getAttribute('aria-expanded'),'true');
   const menu=await page.locator('#navlinks').evaluate(el=>{const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,viewport:innerHeight}});
   assert(menu.bottom<=menu.viewport+1,'Menu clipped at '+width);
   await page.locator('#navlinks a[href="#contato"]').click();
   assert.equal(await page.locator('#menuToggle').getAttribute('aria-expanded'),'false');
   await page.locator('#price-apps').click();assert.equal(await page.locator('#prices .price-card').count(),3);
   await page.locator('#prices [data-brief]').first().click();
   assert(await page.locator('#briefDialog').isVisible());
   assert.equal(await page.locator('#briefName').getAttribute('required'),null);
   assert(await page.locator('#briefGoal').isVisible());
   await page.locator('#briefGoal').fill('Projeto de exemplo para homologação responsiva.');
   await page.locator('#briefForm button[type=submit]').click();
   assert(await page.locator('#briefResult').isVisible());
   await page.locator('#briefDialog [data-close]').first().click();
   await page.locator('#chatLauncher').click();
   const chat=await page.locator('#holtzChat').evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:innerWidth,height:innerHeight}});
   assert(chat.left>=0&&chat.right<=chat.width+1&&chat.top>=0&&chat.bottom<=chat.height+1,'Chat outside viewport '+width);
   await page.locator('#chatInput').fill('What programming language do you use for mobile apps?');
   await page.locator('#chatSend').click();assert.match(await page.locator('#chatLog .chat-bot').last().innerText(),/React Native.*JavaScript/);
   assert.equal(await page.locator('#chatLocale').inputValue(),'en');
   await page.locator('#chatLocale').selectOption('pt-BR');assert.equal(await page.locator('#holtzChat').getAttribute('lang'),'pt-BR');
   await page.locator('#chatClose').click();
   if(width===412){for(const name of ['landing','crm','habit','analytics','api','orders']){await page.locator('[data-open-demo="'+name+'"]').click();assert(await page.locator('#demoDialog').isVisible());await page.locator('#demoDialog [data-close]').click()}}
   await page.close();
   console.log('OK: '+width+' × '+height+' — layout, menu, preços, briefing e chat.');
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
