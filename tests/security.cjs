const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.BASE_URL||'http://localhost:8000/';
const origin=new URL(url).origin;
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const externals=[],errors=[];
  page.on('request',r=>{if(!r.url().startsWith(origin+'/')&&!r.url().startsWith('data:')&&!r.url().startsWith('blob:'))externals.push(r.url())});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(new URL('?lang=pt-BR',url).href,{waitUntil:'networkidle'});
  assert.equal(await page.locator('meta[name=referrer]').getAttribute('content'),'no-referrer');
  assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex, nofollow');
  const csp=await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  for(const d of ["default-src 'self'","script-src 'self'","object-src 'none'","base-uri 'none'","form-action 'none'","frame-src 'none'","connect-src 'self'"])assert(csp.includes(d),d);
  assert(!csp.includes('https:')&&!csp.includes("'unsafe-eval'"));
  assert.equal(await page.evaluate(()=>localStorage.length),0,'No write without an explicit preference');
  assert.equal(await page.evaluate(()=>document.cookie),'');
  await page.evaluate(()=>{window.__securityProbe=0;const script=document.createElement('script');script.textContent='window.__securityProbe=1';document.body.append(script);script.remove()});
  assert.equal(await page.evaluate(()=>window.__securityProbe),0,'Inline script blocked by actual CSP');
  await page.locator('#chatLauncher').click();
  for(const input of ['meu e-mail é exemplo@example.invalid','CPF de teste 000.000.000-00','telefone (00) 00000-0000','cartão 0000 0000 0000 0000','<img id="injection-probe" src=x onerror=alert(1)>']){
   await page.locator('#chatInput').fill(input);await page.locator('#chatSend').click();
   if(!input.startsWith('<')){assert(!(await page.locator('#chatLog').innerText()).includes(input));assert.match(await page.locator('#chatLog .chat-bot').last().innerText(),/Não compartilhe/)}
  }
  assert.equal(await page.locator('#injection-probe').count(),0,'Untrusted HTML remains text');
  await page.locator('#chatHuman').click();
  assert.doesNotMatch(decodeURIComponent(await page.locator('#chatWhatsApp').getAttribute('href')),/example\.invalid|000\.000|injection-probe/);
  await page.locator('#chatBack').click();await page.locator('#chatClose').click();
  await page.locator('#prices [data-brief]').first().click();
  await page.locator('#briefGoal').fill('Exemplo de teste <img id="brief-injection">');
  await page.locator('#briefName').fill('Pessoa de teste');
  await page.locator('#briefForm button[type=submit]').click();
  assert.equal(await page.locator('#brief-injection').count(),0);
  assert.match(await page.locator('#briefPreview').innerText(),/Pessoa de teste/);
  await page.locator('#briefDialog [data-close]').first().click();
  await page.waitForFunction(()=>document.getElementById('briefName').value===''&&!document.getElementById('sendBrief').hasAttribute('href'));
  await page.locator('#localeSelect').selectOption('en');await page.waitForURL('**lang=en**');
  assert.equal(await page.evaluate(()=>localStorage.getItem('holtz.locale')),'en');
  await page.locator('#chatLauncher').click();await page.locator('#chatInput').fill('How much is a website?');await page.locator('#chatSend').click();
  await page.locator('#chatPrivacy').click();assert(await page.locator('#privacyDialog').isVisible());
  assert.match(await page.locator('#privacyDialog').innerText(),/Privacy notice.*updated/s);
  await page.locator('#clearLocalData').click();assert.match(await page.locator('#localDataStatus').innerText(),/Local data cleared/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('holtz.locale')),null);
  assert.equal(await page.locator('#chatLog .chat-user').count(),0);
  assert.deepEqual(externals,[],'No external subresource or chat requests');
  assert.deepEqual(errors,[]);
  console.log('OK: CSP real, sem chamadas externas, sem armazenamento involuntário, redação de dados, XSS como texto, limpeza local e formulário.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
