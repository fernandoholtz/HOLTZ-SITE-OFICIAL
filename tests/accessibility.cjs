const assert=require('node:assert/strict'),{chromium}=require('playwright');
const axe=require.resolve('axe-core/axe.min.js');
const url=process.env.BASE_URL||'http://localhost:8000/';
(async()=>{
 const browser=await chromium.launch({headless:true});
 const failures=[];
 try{
  for(const locale of ['pt-BR','en','es']){
   // Bypass only for axe test instrumentation. Security test uses the actual site CSP.
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',bypassCSP:true});
   await page.goto(new URL('?lang='+locale,url).href,{waitUntil:'networkidle'});
   await page.addScriptTag({path:axe});
   const audit=async area=>{
    const result=await page.evaluate(async()=>window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));
    const failuresHere=result.violations.map(x=>({id:x.id,impact:x.impact,nodes:x.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));
    console.log(locale+' / '+area+': '+result.passes.length+' verificações aprovadas, '+result.incomplete.length+' a revisar manualmente; '+failuresHere.length+' violações.');
    if(failuresHere.length)failures.push({locale,area,violations:failuresHere});
   };
   await audit('página');
   await page.locator('#chatLauncher').click();await audit('chat');
   await page.locator('#chatPrivacy').click();await audit('privacidade');
   await page.locator('#privacyDialog [data-close]').first().click();await page.locator('#chatClose').click();
   await page.locator('#prices [data-brief]').first().click();await audit('briefing');
   await page.locator('#briefDialog [data-close]').first().click();
   // Zoom equivalente a viewport CSS curta; focus order/keyboard and visible menu.
   await page.setViewportSize({width:320,height:568});
   await page.locator('#menuToggle').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('#menuToggle').getAttribute('aria-expanded'),'true');
   await page.keyboard.press('Escape');assert.equal(await page.locator('#menuToggle').getAttribute('aria-expanded'),'false');
   await page.locator('#portfolio-all').focus();await page.keyboard.press('ArrowRight');
   assert.notEqual(await page.locator('#portfolioTabs [aria-selected=true]').getAttribute('id'),'portfolio-all');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   await page.close();
  }
  if(failures.length)console.log(JSON.stringify(failures,null,2));
  assert.equal(failures.length,0,'Axe WCAG violations. Review above.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
