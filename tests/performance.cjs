const assert=require('node:assert/strict'),{chromium}=require('playwright');
const url=process.env.BASE_URL||'http://localhost:8000/';
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:412,height:915},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const session=await page.context().newCDPSession(page);
  await session.send('Network.enable');await session.send('Network.setCacheDisabled',{cacheDisabled:true});
  await session.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular3g'});
  await session.send('Emulation.setCPUThrottlingRate',{rate:4});
  await page.addInitScript(()=>{window.__metrics={lcp:0,cls:0};try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.__metrics.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__metrics.cls+=e.value}).observe({type:'layout-shift',buffered:true})}catch{}});
  await page.goto(new URL('?lang=pt-BR',url).href,{waitUntil:'networkidle'});
  await page.evaluate(()=>document.fonts.ready);
  const metrics=await page.evaluate(()=>({fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0,lcp:window.__metrics.lcp,cls:window.__metrics.cls,bytes:performance.getEntriesByType('resource').reduce((n,r)=>n+r.transferSize,0),external:performance.getEntriesByType('resource').filter(r=>!r.name.startsWith(location.origin)).map(r=>r.name),motion:document.documentElement.dataset.motion,fonts:[...document.fonts].map(f=>({family:f.family,status:f.status}))}));
  console.log(JSON.stringify(metrics,null,2));
  assert(metrics.fcp>0&&metrics.fcp<7000,'FCP regression budget 7s on simulated constrained mobile');
  assert(metrics.bytes<1200000,'initial resource budget 1.2 MB');
  assert.deepEqual(metrics.external,[]);
  assert.equal(metrics.motion,'orbit','Mobile starts with orbit unless reduced motion is requested');
  assert(metrics.fonts.some(f=>f.family==='Fraunces'&&f.status==='loaded'));
  assert(metrics.fonts.some(f=>f.family==='Inter Tight'&&f.status==='loaded'));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
