'use strict';

/* M0. Utilitários e localização */
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>Array.from(root.querySelectorAll(s));
const node=(tag,cls,text,translate=true)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=translate?String(t(text)):String(text);return n};
const button=(text,cls='btn')=>{const b=node('button',cls,text);b.type='button';return b};
const money=value=>new Intl.NumberFormat(holtzLocale.locale,{style:'currency',currency:'BRL',maximumFractionDigits:0}).format(value);
const studio=Object.freeze({
 email:$('#contactEmail').getAttribute('href').replace(/^mailto:/,'').split('?')[0],
 whatsapp:new URL($('#contactWhatsapp').href).pathname.replace(/\D/g,''),
 linkedin:$('#contactLinkedin').href,city:'Colombo, PR',timezone:'UTC-3'
});
const contactMessage='Olá, Fernando! Conheci a holtz. e gostaria de conversar sobre um projeto.';
const mailLink=(subject,body)=>'mailto:'+studio.email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
const whatsappLink=()=> 'https://wa.me/'+studio.whatsapp+'?text='+encodeURIComponent(t(contactMessage));
const prefersReduced=matchMedia('(prefers-reduced-motion: reduce)');
const coarsePointer=matchMedia('(pointer: coarse)');
const overlayOpen=()=>['dialogOpen','chatOpen','menuOpen'].some(key=>root.dataset[key]==='true');

/* M1. Movimento */
const economicalConnection=()=>navigator.connection?.saveData===true||['slow-2g','2g'].includes(navigator.connection?.effectiveType);
// Touch and slow connections limit rendering cost, not the visual experience.
const defaultMotion=()=>prefersReduced.matches?'calm':'orbit';
let motion=defaultMotion(),motionExplicit=false;
const root=document.documentElement;
function setMotion(next,explicit=false){
 if(!['orbit','calm','paused'].includes(next))return;
 if(explicit)motionExplicit=true;
 motion=next;root.dataset.motion=motion;
 ['#motionSelect','#mobileMotionSelect'].forEach(id=>{const select=$(id);if(select)select.value=motion});
 if(motion!=='orbit'){resetTilt();sunPointer=null;root.style.setProperty('--sun-x','0px');root.style.setProperty('--sun-y','0px')}
 if(motion==='paused'){
  stopScene();
  if(scrollFrame){cancelAnimationFrame(scrollFrame);scrollFrame=0}
  if(lightFrame){cancelAnimationFrame(lightFrame);lightFrame=0}
  revealAll();
 }else{
  if(!sceneWidth||sceneWidth!==innerWidth||sceneHeight!==innerHeight)resizeScene();
  refreshScene();
  if(motion==='calm')revealAll();
 }
 updateScroll();
}
function bindMotion(){
 ['#motionSelect'].forEach(id=>$(id).addEventListener('change',e=>setMotion(e.currentTarget.value,true)));
 const onPreferenceChange=()=>{if(!motionExplicit)setMotion(defaultMotion())};
 if(prefersReduced.addEventListener)prefersReduced.addEventListener('change',onPreferenceChange);
 else prefersReduced.addListener?.(onPreferenceChange);
}

/* M2. Cena multi-plano, meteoros e renderização */
const canvas=$('#stars'),ctx=canvas.getContext('2d'),meteorCanvas=$('#meteorCanvas'),meteorCtx=meteorCanvas.getContext('2d');

let sceneWidth=0,sceneHeight=0,stars=[],sceneFrame=0,lastDraw=0,meteors=[],starsVisible=true,resizeTimer=0;
let sceneScroll=0,sunPointer=null,pageSuspended=false;
let meteorElapsed=0,meteorLastTick=null,meteorPlan=[],meteorCursor=0;
function resizeScene(){
 if(!ctx||motion==='paused'||document.hidden||pageSuspended)return;
 sceneWidth=innerWidth;sceneHeight=innerHeight;
 const dpr=Math.min(devicePixelRatio||1,coarsePointer.matches?1.25:1.5);
 canvas.width=Math.round(sceneWidth*dpr);canvas.height=Math.round(sceneHeight*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 meteorCanvas.width=canvas.width;meteorCanvas.height=canvas.height;meteorCtx?.setTransform(dpr,0,0,dpr,0,0);
 const count=Math.round(Math.min(255,sceneWidth*sceneHeight/6500+52)*(sceneWidth<=760?.7:1));
 const layers=[.2,.5,1];
 stars=Array.from({length:count},(_,i)=>({x:Math.random()*sceneWidth,y:Math.random()*sceneHeight,depth:layers[i%3],r:.42+Math.random()*.83,phase:Math.random()*Math.PI*2,gold:i%13===0,bright:i%23===0}));
 pauseMeteors();drawScene(performance.now(),false);
}
function drawScene(t,animate=false){
 if(!ctx||!starsVisible||document.hidden||pageSuspended||motion==='paused'||!sceneHeight)return;
 ctx.clearRect(0,0,sceneWidth,sceneHeight);
 for(const star of stars){
  const alpha=(star.bright?.48:.19+star.depth*.23)*(animate?.79+.21*Math.sin(t*.00115+star.phase):1);
  const y=((star.y-sceneScroll*.087*star.depth)%sceneHeight+sceneHeight)%sceneHeight;
  const x=((star.x+Math.sin(sceneScroll*.0007)*13*star.depth)%sceneWidth+sceneWidth)%sceneWidth;
  if(star.bright){
   const halo=ctx.createRadialGradient(x,y,0,x,y,star.r*5.7);
   halo.addColorStop(0,'rgba(212,229,255,'+alpha*.25+')');halo.addColorStop(1,'rgba(212,229,255,0)');
   ctx.fillStyle=halo;ctx.fillRect(x-star.r*5.7,y-star.r*5.7,star.r*11.4,star.r*11.4);
  }
  ctx.fillStyle=star.gold?'rgba(246,220,166,'+alpha+')':'rgba(190,220,235,'+alpha+')';
  ctx.beginPath();ctx.arc(x,y,star.r*(.72+.28*star.depth),0,Math.PI*2);ctx.fill();
 }
 drawMeteors(t,animate);
}
// Uma viagem por seção: sete pontos iniciais e três passagens isoladas.
// O tempo só avança enquanto a animação está ativa e a aba visível.
const METEOR_CYCLE=60000;
const meteorPalette=[
 {tint:'255,188,119',head:'255,226,180'},
 {tint:'138,207,255',head:'203,235,255'},
 {tint:'194,169,255',head:'230,213,255'},
 {tint:'151,224,210',head:'213,250,238'},
 {tint:'243,151,137',head:'255,213,198'},
 {tint:'245,220,160',head:'255,242,213'},
 {tint:'188,209,235',head:'230,244,255'}
];
const meteorRandom=(a,b)=>a+Math.random()*(b-a);
function shuffleMeteor(items){
 const copy=items.slice();
 for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}
 return copy;
}
function planMeteors(opening=true){
 const colors=shuffleMeteor(meteorPalette);
 const lanes=shuffleMeteor([.11,.24,.37,.50,.63,.76,.89]);
 const initial=colors.map((color,i)=>({
  at:400+i*260+meteorRandom(0,185),lane:lanes[i]+meteorRandom(-.025,.025),color,opening:true
 }));
 // Três meteoros independentes, cada um em uma região diferente da tela.
 const remaining=shuffleMeteor([.16,.50,.84]);
 const later=[meteorRandom(9500,12500),meteorRandom(24500,29000),meteorRandom(45000,49000)]
  .map((at,i)=>({at,lane:remaining[i]+meteorRandom(-.035,.035),color:meteorPalette[Math.floor(Math.random()*meteorPalette.length)],opening:false}));
 return [...(opening?initial:[]),...later].sort((a,b)=>a.at-b.at);
}
function resetMeteorCycle(t=performance.now()){
 meteorElapsed=0;meteorLastTick=null;meteorPlan=planMeteors();meteorCursor=0;
 // Interrompe a sequência da seção anterior sem cortar abruptamente uma cauda visível.
 meteors=meteors.filter(m=>m.start<=t&&m.start+m.duration>t)
  .map(m=>({...m,fadeAt:m.fadeAt??t}));
}
function pauseMeteors(){
 meteorLastTick=null;meteors=[];
}
function spawnMeteor(event,start){
 const w=sceneWidth,h=sceneHeight,compact=w<=760;
 const tail=compact?meteorRandom(37,68):meteorRandom(65,112);
 const direction=Math.random()>.5?1:-1;
 const drift=direction*w*meteorRandom(.12,.28);
 const midX=w*event.lane,x=midX-drift*.5;
 const y=-tail-meteorRandom(5,55);
 return {
  x,y,dx:drift,dy:h+tail+meteorRandom(20,60)-y,start,
  duration:meteorRandom(2850,3350),tail,
  strength:event.opening?meteorRandom(.57,.77):meteorRandom(.40,.63),
  radius:meteorRandom(.58,1.05),glow:compact?meteorRandom(23,39):meteorRandom(37,65),
  tint:event.color.tint,head:event.color.head,opening:event.opening
 };
}
function drawMeteors(t,animate){
 if(!meteorCtx)return;
 meteorCtx.clearRect(0,0,sceneWidth,sceneHeight);
 if(!animate){pauseMeteors();return}
 if(!meteorPlan.length)resetMeteorCycle(t);
 if(meteorLastTick!==null)meteorElapsed+=Math.min(200,Math.max(0,t-meteorLastTick));
 meteorLastTick=t;
 if(meteorElapsed>=METEOR_CYCLE){
  meteorElapsed%=METEOR_CYCLE;meteorPlan=planMeteors(false);meteorCursor=0;
 }
 while(meteorCursor<meteorPlan.length&&meteorPlan[meteorCursor].at<=meteorElapsed){
  const event=meteorPlan[meteorCursor++],late=meteorElapsed-event.at;
  // Se houve uma suspensão de frames, ignora passagens antigas em vez de despejá-las juntas.
  if(late<=650)meteors.push(spawnMeteor(event,t-late));
 }
 meteorCtx.globalCompositeOperation='lighter';
 for(const m of meteors){
  const progress=(t-m.start)/m.duration;
  if(progress<0||progress>=1)continue;
  const x=m.x+m.dx*progress,y=m.y+m.dy*progress;
  const ending=m.fadeAt===undefined?1:Math.max(0,1-(t-m.fadeAt)/340);
  const fade=Math.min(1,progress/.15,(1-progress)/.22);
  const a=fade*fade*m.strength*ending;
  if(a<=0)continue;
  const length=Math.hypot(m.dx,m.dy),tailX=x-m.dx/length*m.tail,tailY=y-m.dy/length*m.tail;
  if(x<-m.tail-m.glow||x>sceneWidth+m.tail+m.glow||y<-m.tail-m.glow||y>sceneHeight+m.tail+m.glow)continue;
  const halo=meteorCtx.createRadialGradient(x,y,0,x,y,m.glow);
  halo.addColorStop(0,'rgba('+m.tint+','+a*.055+')');halo.addColorStop(.32,'rgba('+m.tint+','+a*.023+')');halo.addColorStop(1,'rgba('+m.tint+',0)');
  meteorCtx.fillStyle=halo;meteorCtx.fillRect(x-m.glow,y-m.glow,m.glow*2,m.glow*2);
  const trailGlow=meteorCtx.createLinearGradient(x,y,tailX,tailY);
  trailGlow.addColorStop(0,'rgba('+m.tint+','+a*.19+')');trailGlow.addColorStop(.3,'rgba('+m.tint+','+a*.075+')');trailGlow.addColorStop(1,'rgba('+m.tint+',0)');
  meteorCtx.strokeStyle=trailGlow;meteorCtx.lineWidth=m.radius*3.4;meteorCtx.lineCap='round';
  meteorCtx.beginPath();meteorCtx.moveTo(x,y);meteorCtx.lineTo(tailX,tailY);meteorCtx.stroke();
  const g=meteorCtx.createLinearGradient(x,y,tailX,tailY);
  g.addColorStop(0,'rgba('+m.head+','+a+')');g.addColorStop(.24,'rgba('+m.tint+','+a*.70+')');g.addColorStop(.60,'rgba('+m.tint+','+a*.24+')');g.addColorStop(1,'rgba('+m.tint+',0)');
  meteorCtx.strokeStyle=g;meteorCtx.lineWidth=m.radius;
  meteorCtx.beginPath();meteorCtx.moveTo(x,y);meteorCtx.lineTo(tailX,tailY);meteorCtx.stroke();
  meteorCtx.fillStyle='rgba('+m.head+','+a+')';meteorCtx.beginPath();meteorCtx.arc(x,y,m.radius,0,Math.PI*2);meteorCtx.fill();
 }
 meteorCtx.globalCompositeOperation='source-over';
 meteors=meteors.filter(m=>t<m.start+m.duration&&(m.fadeAt===undefined||t<m.fadeAt+340));
}
function stopScene(){if(sceneFrame)cancelAnimationFrame(sceneFrame);sceneFrame=0;pauseMeteors();meteorCtx?.clearRect(0,0,sceneWidth,sceneHeight)}
function sceneTick(t){
 sceneFrame=0;
 if(motion!=='orbit'||document.hidden||pageSuspended||!starsVisible||overlayOpen())return;
 if(t-lastDraw>=1000/(economicalConnection()?15:coarsePointer.matches?24:30)){
  lastDraw=t;drawScene(t,true);
  if(sunPointer){root.style.setProperty('--sun-x',sunPointer.x+'px');root.style.setProperty('--sun-y',sunPointer.y+'px');sunPointer=null}
 }
 sceneFrame=requestAnimationFrame(sceneTick);
}
function refreshScene(){
 stopScene();
 if(!starsVisible||document.hidden||pageSuspended||motion==='paused'||overlayOpen())return;
 if(motion==='orbit'){lastDraw=0;sceneFrame=requestAnimationFrame(sceneTick)}
 else drawScene(performance.now(),false);
}
function bindScene(){
 $('#starToggle').addEventListener('click',()=>{
  starsVisible=!starsVisible;canvas.classList.toggle('off',!starsVisible);meteorCanvas.classList.toggle('off',!starsVisible);$('.cosmos-backdrop').style.opacity=starsVisible?'.9':'0';
  $('#starToggle').setAttribute('aria-pressed',String(starsVisible));
  $('#starToggle').textContent=t(starsVisible?'Ocultar pontos de luz':'Mostrar pontos de luz');
  refreshScene();
 });
 window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(motion!=='paused'){resizeScene();refreshScene()}},160)});
 // Embedded browsers may restore a cached page without a fresh startup.
 const suspend=()=>{stopScene();if(scrollFrame){cancelAnimationFrame(scrollFrame);scrollFrame=0}if(lightFrame){cancelAnimationFrame(lightFrame);lightFrame=0}};
 const resume=()=>{
  if(pageSuspended||document.hidden||motion==='paused')return;
  const changed=sceneWidth!==innerWidth||sceneHeight!==innerHeight;
  if(changed)resizeScene();
  if(changed||!sceneFrame)refreshScene();
  scheduleScroll();
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else resume()});
 window.addEventListener('pagehide',()=>{pageSuspended=true;suspend()});
 window.addEventListener('pageshow',()=>{pageSuspended=false;resume()});
 window.addEventListener('focus',resume);
}

/* M3. Órbita e micro-interações */
let lightFrame=0,lightPointer=null;
function resetTilt(){root.style.setProperty('--tilt-x','0deg');root.style.setProperty('--tilt-y','0deg')}
function bindInteractions(){
 const hero=$('#inicio');
 hero.addEventListener('pointermove',event=>{
  if(motion!=='orbit'||event.pointerType!=='mouse')return;
  const r=hero.getBoundingClientRect(),x=Math.max(-1,Math.min(1,(event.clientX-r.left)/r.width*2-1)),y=Math.max(-1,Math.min(1,(event.clientY-r.top)/r.height*2-1));
  root.style.setProperty('--tilt-x',(-y*6).toFixed(2)+'deg');root.style.setProperty('--tilt-y',(x*6).toFixed(2)+'deg');
 });
 hero.addEventListener('pointerleave',resetTilt);
 document.addEventListener('pointermove',event=>{
  if(motion==='paused'||event.pointerType!=='mouse')return;
  if(motion==='orbit'){sunPointer={x:Math.round((event.clientX/innerWidth-.5)*16),y:Math.round((event.clientY/innerHeight-.5)*12)}}
  const card=event.target.closest('.service,.project,.price-card,.contact-panel');if(!card)return;
  lightPointer={card,x:event.clientX,y:event.clientY};
  if(lightFrame)return;
  lightFrame=requestAnimationFrame(()=>{
   lightFrame=0;if(motion==='paused'||!lightPointer?.card.isConnected)return;
   const {card,x,y}=lightPointer,rect=card.getBoundingClientRect();
   card.style.setProperty('--mx',(x-rect.left)+'px');card.style.setProperty('--my',(y-rect.top)+'px');
  });
 },{passive:true});
 document.addEventListener('pointerdown',event=>{
  if(motion==='paused'||(motion==='calm'&&prefersReduced.matches))return;
  const b=event.target.closest('.btn');if(!b)return;
  const rect=b.getBoundingClientRect();b.style.setProperty('--rx',(event.clientX-rect.left)+'px');b.style.setProperty('--ry',(event.clientY-rect.top)+'px');
  b.classList.remove('rippling');clearTimeout(b.rippleTimer);
  b.rippleTimer=setTimeout(()=>{if(motion!=='paused'&&b.isConnected){b.classList.add('rippling');b.rippleTimer=setTimeout(()=>b.classList.remove('rippling'),400)}},0);
 },{passive:true});
}

/* M4. Horizonte, progresso e revelação */
let scrollFrame=0,revealObserver=null;
const revealItems=$$('.reveal');
function revealAll(){
 if(revealObserver){revealObserver.disconnect();revealObserver=null}
 revealItems.forEach(el=>{el.classList.add('revealed');el.classList.remove('reveal-ready');el.style.removeProperty('will-change')});
}
function initReveals(){
 if(motion!=='orbit'||coarsePointer.matches||!('IntersectionObserver'in window)){revealAll();return}
 revealObserver=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{
   if(!entry.isIntersecting)return;
   const el=entry.target;
   if(motion!=='orbit'){el.classList.add('revealed');return}
   el.style.willChange='transform,opacity';el.classList.add('revealed');setTimeout(()=>el.style.removeProperty('will-change'),420);
   revealObserver?.unobserve(el);
  });
 },{threshold:.07,rootMargin:'0px 0px 60px 0px'});
 revealItems.forEach(el=>{el.classList.add('reveal-ready');revealObserver.observe(el)});
}
function updateScroll(){
 const y=Math.max(0,scrollY),total=Math.max(0,document.documentElement.scrollHeight-innerHeight),progress=total?Math.min(1,y/total):0;
 const current=readCurrentSection();
 sceneScroll=y;root.style.setProperty('--sun-progress',String(progress));applyCurrentSection(current);
 if(motion==='calm'&&!overlayOpen())drawScene(performance.now(),false);
}
function scheduleScroll(){
 if(document.hidden)return;
 if(motion==='paused'){updateScroll();return}
 if(scrollFrame)return;
 scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;updateScroll()});
}
function bindScroll(){window.addEventListener('scroll',scheduleScroll,{passive:true});window.addEventListener('resize',scheduleScroll);if('ResizeObserver'in window){const resize=new ResizeObserver(scheduleScroll);resize.observe($('main'))}}

/* M5. Catálogo e estudos de caso */
const cases={
 crm:{name:'Fluxo CRM',service:'Sistema web / CRM',intro:'Um estudo demonstrativo de um sistema web para acompanhar oportunidades comerciais. O mockup e o demo mostram a experiência proposta, sem representar um produto publicado.',sections:[
 {title:'Problema',body:'Uma equipe pequena registra contatos em planilhas e mensagens separadas. A falta de uma visão compartilhada dificulta acompanhar etapas, responsáveis e próximos passos.'},
 {title:'Solução',body:'Organizar contatos em um pipeline com estados explícitos: novo, em contato e fechado. Cada etapa tem indicadores e uma ação simples de avanço, com histórico e permissões previstos para o sistema real.'},
 {title:'Arquitetura proposta',body:'Front-end em React, API REST e PostgreSQL para persistência. Autenticação e autorização seriam definidas no escopo, assim como validação de entradas e regras de acesso.'},
 {title:'Resultado do protótipo',body:'A demonstração local permite acompanhar três contatos, mover cada lead e atualizar os contadores. O fluxo evidencia como uma equipe poderia centralizar o acompanhamento; não mede resultados de um cliente real.'}
 ]},
 ritmo:{name:'Ritmo',service:'Aplicativo mobile',intro:'Estudo demonstrativo de um app voltado à organização de hábitos. A interface apresenta uma proposta de experiência móvel, sem alegar publicação ou métricas de usuários.',sections:[
 {title:'Problema',body:'Ferramentas de produtividade podem exigir muitas etapas apenas para registrar tarefas simples. A necessidade é acompanhar hábitos sem aumentar a carga de organização.'},
 {title:'Solução',body:'Uma visão diária apresenta a lista de hábitos, estados de conclusão e um indicador de progresso. O fluxo prioriza toques rápidos e retomada ao abrir o aplicativo.'},
 {title:'Arquitetura proposta',body:'React Native e Expo para iOS e Android, com persistência local. Sincronização, autenticação e notificações podem ser adicionadas se fizerem parte do escopo.'},
 {title:'Resultado do protótipo',body:'O mockup demonstra uma rotina compacta, com progresso visível e leitura simples. O próximo passo de um projeto real seria validar o fluxo com usuários e definir a persistência.'}
 ]}
};
const projects=Object.freeze({
 landing:{name:'Linha & Forma',service:'Site ou landing page',description:'Escolha um serviço e um horário. Nenhum agendamento real é enviado.'},
 crm:{name:'Fluxo CRM',service:'Sistema web / CRM',description:'Mova contatos pelas etapas do pipeline. Os dados são fictícios e reiniciam a cada abertura.'},
 habit:{name:'Ritmo',service:'Aplicativo mobile',description:'Marque os hábitos e acompanhe a evolução do dia.'},
 analytics:{name:'Observatório',service:'Dados e automação',description:'Compare indicadores fictícios em três períodos.'},
 api:{name:'Ponte API',service:'APIs e integrações',description:'Compare uma requisição sem credencial e outra autorizada. Nenhuma API externa é chamada.'},
 orders:{name:'Pedido direto',service:'Aplicativo mobile',description:'Adicione itens ao carrinho e simule o pedido. Nenhum pagamento é processado.'}
});
function tabKeyboard(list,activate){
 list.addEventListener('keydown',event=>{
  const tabs=$$('[role="tab"]',list),current=tabs.indexOf(document.activeElement);if(current<0)return;
  let index=current;
  if(event.key==='ArrowRight'||event.key==='ArrowDown')index=(current+1)%tabs.length;
  else if(event.key==='ArrowLeft'||event.key==='ArrowUp')index=(current-1+tabs.length)%tabs.length;
  else if(event.key==='Home')index=0;
  else if(event.key==='End')index=tabs.length-1;
  else return;
  event.preventDefault();activate(tabs[index]);tabs[index].focus();
 });
}
function selectTab(list,selected,panel){
 $$('[role="tab"]',list).forEach(tab=>{const active=tab===selected;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1});
 panel.setAttribute('aria-labelledby',selected.id);
}
const portfolioTabs=$('#portfolioTabs'),portfolioPanel=$('#portfolioPanel');
function filterPortfolio(tab){
 selectTab(portfolioTabs,tab,portfolioPanel);const filter=tab.dataset.filter;
 $$('[data-case-category]',portfolioPanel).forEach(item=>item.hidden=filter!=='all'&&filter!==item.dataset.caseCategory);
 portfolioPanel.classList.toggle('single',filter!=='all');
 $$('.case-group',portfolioPanel).forEach(group=>{
  const count=$$('[data-case-category]:not([hidden])',group).length;group.hidden=count===0;group.classList.toggle('one',count===1);
 });
 scheduleScroll();
}
let caseKey='';
function openCase(key,trigger){
 const item=cases[key];if(!item)return;caseKey=key;
 $('#caseTitle').textContent=t(item.name);$('#caseIntro').textContent=t(item.intro);
 const target=$('#caseNarrative');target.replaceChildren();
 item.sections.forEach(part=>{const section=node('section');section.append(node('h3','',part.title),node('p','',part.body));target.append(section)});
 $('#caseDemo').hidden=false;$('#caseDemo').textContent=t(key==='crm'?'Experimentar o CRM':'Experimentar o app');
 showDialog($('#caseDialog'),trigger);
}
function bindCatalog(){
 portfolioTabs.addEventListener('click',event=>{const tab=event.target.closest('[role="tab"]');if(tab)filterPortfolio(tab)});
 tabKeyboard(portfolioTabs,filterPortfolio);
 $('#caseBrief').addEventListener('click',e=>{if(caseKey)openBrief(e.currentTarget,cases[caseKey].service)});
 $('#caseDemo').addEventListener('click',e=>{if(caseKey)openProject(caseKey==='crm'?'crm':'habit',e.currentTarget)});
}

/* M6. Investimento: três abas, doze planos */
const pricing={
 web:{label:'Sites e páginas',service:'Site ou landing page',plans:[
  {name:'Essencial',value:390,tier:'entry',term:'1–2 semanas',description:'Landing page de entrada.',scope:['1 página responsiva','Chamada para contato','SEO básico e publicação','1 rodada de ajustes'],excludes:'Domínio, hospedagem, textos e imagens sob produção específica.'},
  {name:'Profissional',value:950,tier:'growth',term:'2–3 semanas',description:'Presença comercial com captação.',scope:['Até 3 páginas ou seções ampliadas','Formulário integrado a planilha','SEO básico e acessibilidade inicial','2 rodadas de ajustes'],excludes:'Conteúdo editorial, hospedagem e integrações avançadas.'},
  {name:'Completo',value:2500,tier:'custom',term:'3–6 semanas',description:'Estrutura institucional sob medida.',scope:['Até 6 páginas acordadas','Mini painel de leads','Integrações conforme escopo','2 rodadas de ajustes'],excludes:'Infraestrutura recorrente e funcionalidades fora do escopo.'}]},
 apps:{label:'Aplicativos',service:'Aplicativo mobile',plans:[
  {name:'Protótipo',value:650,tier:'entry',term:'1–2 semanas',description:'Validação de uma ideia antes do desenvolvimento.',scope:['Fluxo de até 4 telas','Protótipo navegável','Avaliação do escopo','Sem publicação em lojas'],excludes:'Aplicação funcional, back-end e publicação.'},
  {name:'MVP',value:3500,tier:'growth',term:'4–8 semanas',description:'Primeira versão funcional de um produto.',scope:['Até 5 telas principais','React Native / Expo','Integração simples com back-end','Testes básicos de fluxo'],excludes:'Taxas das lojas, infraestrutura e integrações complexas.'},
  {name:'Sob medida',value:8000,tier:'custom',term:'8–12+ semanas',description:'Aplicativo com necessidades específicas.',scope:['Arquitetura e telas personalizadas','Autenticação e dados conforme escopo','Testes e documentação acordados','Publicação orçada à parte'],excludes:'Taxas de terceiros, licenças e suporte após entrega.'}]},
 systems:{label:'Sistemas e APIs',service:'Sistema web / CRM',plans:[
  {name:'Integração',value:650,tier:'entry',term:'1–2 semanas',description:'Conecte um fluxo ou ferramenta.',scope:['Uma integração de baixa complexidade','Validação de dados','Documentação de uso','Entrega de código acordado'],excludes:'Assinaturas de APIs, serviços externos e novas integrações.'},
  {name:'Sistema inicial',value:2500,tier:'growth',term:'3–5 semanas',description:'Mini CRM ou painel operacional.',scope:['Até 3 módulos simples','Banco de dados ou planilhas','Permissões conforme escopo','Painel inicial'],excludes:'Infraestrutura recorrente, migrações complexas e customizações adicionais.'},
  {name:'Sob medida',value:6000,tier:'custom',term:'6–10+ semanas',description:'Software com arquitetura dedicada.',scope:['Módulos e regras de negócio','APIs e integrações','Autenticação e permissões','Testes e documentação acordados'],excludes:'Custos de infraestrutura, licenças e módulos fora da proposta.'}]},
 data:{label:'Dados e automação',service:'Dados e automação',plans:[
  {name:'Painel',value:450,tier:'entry',term:'1–2 semanas',description:'Visualização de indicadores existentes.',scope:['Uma fonte de dados','Até 5 indicadores','Filtros básicos','Instruções de uso'],excludes:'Licenças, coleta e limpeza extensa de dados.'},
  {name:'Automação',value:950,tier:'growth',term:'2–3 semanas',description:'Reduza tarefas repetitivas.',scope:['Um fluxo automatizado','Integração com planilhas ou API','Tratamento básico de erros','Documentação de operação'],excludes:'Assinaturas de ferramentas, fluxos adicionais e monitoramento contínuo.'},
  {name:'Análise sob medida',value:2500,tier:'custom',term:'3–6 semanas',description:'Estrutura de dados para decisões.',scope:['Múltiplas fontes conforme escopo','Preparação e transformação','Painel personalizado','Regras e indicadores documentados'],excludes:'Licenças, aquisição de dados e suporte contínuo.'}]}
};
const priceCategories={web:{label:'Sites e páginas',groups:['web']},apps:{label:'Aplicativos',groups:['apps']},systems:{label:'Sistemas, APIs e dados',groups:['systems','data']}};
const priceTabs=$('#priceTabs'),pricePanel=$('#prices');
function renderPrices(category,preferredGroup=''){
 if(!Object.hasOwn(priceCategories,category))return;
 const selected=$('#price-'+category);selectTab(priceTabs,selected,pricePanel);pricePanel.replaceChildren();
 const groupKeys=priceCategories[category].groups.slice();
 if(preferredGroup&&groupKeys.includes(preferredGroup))groupKeys.sort((a,b)=>a===preferredGroup?-1:b===preferredGroup?1:0);
 const tiers={entry:'Entrada',growth:'Evolução',custom:'Personalizado'};
 groupKeys.forEach(groupKey=>{
  const data=pricing[groupKey];
  if(groupKeys.length>1)pricePanel.append(node('h3','price-group-title',data.label));
  data.plans.forEach(plan=>{
   const card=node('article','price-card');card.dataset.tier=plan.tier;
   const scope=node('ul');plan.scope.forEach(item=>scope.append(node('li','',item)));
   const exclusions=node('div','price-excludes');exclusions.append(node('span','','Não incluso'),node('p','',plan.excludes));
   const action=button('Solicitar proposta ↗','btn outline');
   action.dataset.brief='';action.dataset.service=groupKey==='systems'&&plan.tier==='entry'?'APIs e integrações':data.service;action.dataset.plan=t(plan.name)+' — '+money(plan.value);action.dataset.term=t(plan.term);
   card.append(node('span','price-meta',tiers[plan.tier]),node('h3','',plan.name),node('p','price-value',money(plan.value)),node('p','caption','A partir de · por projeto'),node('p','price-term',t('Prazo estimado: ')+t(plan.term)),node('p','description',plan.description),scope,exclusions,action);pricePanel.append(card);
  });
 });
 scheduleScroll();
}
function initPricing(){
 Object.entries(priceCategories).forEach(([key,value])=>{const tab=button(value.label,'tab');tab.id='price-'+key;tab.dataset.category=key;tab.setAttribute('role','tab');tab.setAttribute('aria-controls','prices');tab.setAttribute('aria-selected','false');tab.tabIndex=-1;priceTabs.append(tab)});
 priceTabs.addEventListener('click',e=>{const tab=e.target.closest('[role="tab"]');if(tab)renderPrices(tab.dataset.category)});
 tabKeyboard(priceTabs,tab=>renderPrices(tab.dataset.category));renderPrices('web');
}

/* M7. Demos com estado encerrado no diálogo */
function demoStat(label,value){const item=node('div','demo-stat',label);item.append(node('strong','',value));return item}
function demoAction(label,handler,cls='btn'){const b=button(label,cls);b.addEventListener('click',handler);return b}
function labelControl(labelText,id,control){const wrap=node('div','field'),label=node('label','',labelText);label.htmlFor=id;control.id=id;wrap.append(label,control);return wrap}
function demoChart(values){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 420 132');svg.setAttribute('class','demo-chart');svg.setAttribute('role','img');svg.setAttribute('aria-label',t('Gráfico ilustrativo de desempenho no período'));
 [30,65,100].forEach(y=>{const l=document.createElementNS(ns,'line');l.setAttribute('x1','8');l.setAttribute('x2','412');l.setAttribute('y1',y);l.setAttribute('y2',y);l.setAttribute('stroke','#2a3e50');svg.append(l)});
 const line=document.createElementNS(ns,'polyline');line.setAttribute('points',values.map((v,i)=>(10+i*400/(values.length-1))+','+(116-v*.92)).join(' '));line.setAttribute('fill','none');line.setAttribute('stroke','#7ee0d4');line.setAttribute('stroke-width','3');line.setAttribute('stroke-linecap','round');line.setAttribute('stroke-linejoin','round');svg.append(line);
 return svg;
}
function buildDemo(id,container,announce){
 if(id==='landing'){
  const state={service:'Corte — R$ 45',time:''};
  const select=node('select');['Corte — R$ 45','Barba — R$ 30','Corte + barba — R$ 65'].forEach(value=>select.append(new Option(t(value),value)));
  select.addEventListener('change',()=>{state.service=select.value;if(state.time)announce(t('Seleção: ')+state.time+' · '+t(state.service)+t('. Nenhuma reserva foi enviada.'))});
  const slots=node('div','demo-row');slots.setAttribute('role','group');slots.setAttribute('aria-label',t('Horários de exemplo'));
  ['10:00','14:30','17:00'].forEach(time=>{
   const b=demoAction(time,()=>{state.time=time;$$('button',slots).forEach(control=>control.setAttribute('aria-pressed',String(control===b)));announce(t('Horário selecionado: ')+time+' · '+t(state.service)+t('. Nenhuma reserva foi enviada.'))});
   b.setAttribute('aria-pressed','false');slots.append(b);
  });
  container.append(node('h3','','Seu estilo. Seu momento.'),labelControl('Serviço','demoBookingService',select),slots);
 }
 if(id==='crm'){
  const state={leads:[{name:'Lead A',step:0},{name:'Lead B',step:0},{name:'Lead C',step:1}]},names=['Novo','Em contato','Fechado'];
  const stats=node('div','demo-stats'),list=node('div','lead-list');
  function render(index=-1){
   stats.replaceChildren();names.forEach((label,i)=>stats.append(demoStat(label,state.leads.filter(lead=>lead.step===i).length)));
   list.replaceChildren();
   state.leads.forEach((lead,i)=>{
    const row=node('div','lead-row'),label=node('div');label.append(node('strong','',lead.name),node('small','',names[lead.step]));
    const next=demoAction(lead.step===2?'Concluído':'Avançar etapa →',()=>{lead.step=Math.min(2,lead.step+1);announce(lead.name+': '+t(names[lead.step])+'.');render(i)});
    next.disabled=lead.step===2;next.setAttribute('aria-label',t('Avançar etapa de ')+lead.name);row.append(label,next);list.append(row);
   });
   if(index>=0){const controls=$$('button',list),next=controls[index]&&!controls[index].disabled?controls[index]:controls.find(b=>!b.disabled);if(next)next.focus();else $('#demoStatus').focus()}
  }
  const reset=demoAction('Reiniciar demo',()=>{state.leads.forEach((lead,i)=>lead.step=i===2?1:0);render();announce('Demonstração reiniciada.')});
  container.append(stats,list,node('div','demo-row'));container.lastChild.append(reset);render();
 }
 if(id==='habit'){
  const state={habits:[false,false,false]},progress=node('progress','demo-progress');progress.max=3;progress.value=0;progress.setAttribute('aria-label',t('Hábitos concluídos'));
  container.append(node('h3','','Seu dia em progresso'),progress);
  ['Estudar 30 minutos','Caminhar','Organizar tarefas'].forEach((name,index)=>{
   const row=node('div','demo-option'),label=node('label','',name),check=node('input');
   check.type='checkbox';check.id='demoHabit'+index;label.htmlFor=check.id;
   check.addEventListener('change',()=>{state.habits[index]=check.checked;progress.value=state.habits.filter(Boolean).length;announce(progress.value+t(' de 3 hábitos concluídos.'))});
   row.append(label,check);container.append(row);
  });
 }
 if(id==='analytics'){
  const datasets={7:{visits:78,leads:11,sales:2,values:[24,40,35,72,50,83,100]},30:{visits:248,leads:32,sales:8,values:[32,56,43,74,65,90,78,100]},90:{visits:890,leads:108,sales:27,values:[18,36,43,64,62,84,90,100]}},state={period:30};
  const controls=node('div','demo-row'),output=node('div');controls.setAttribute('role','group');controls.setAttribute('aria-label',t('Período dos indicadores'));
  function render(){const data=datasets[state.period],stats=node('div','demo-stats');stats.append(demoStat('Visitas',data.visits),demoStat('Leads',data.leads),demoStat('Vendas',data.sales));output.replaceChildren(stats,demoChart(data.values));$$('button',controls).forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.period)===state.period)))}
  [7,30,90].forEach(period=>{const b=demoAction(period+t(' dias'),()=>{state.period=period;render();announce(t('Indicadores de ')+period+t(' dias.'))});b.dataset.period=period;controls.append(b)});
  container.append(controls,output);render();
 }
 if(id==='api'){
  const code=node('pre','demo-code','// Aguardando requisição simulada');
  const row=node('div','demo-row');
  row.append(demoAction('Sem token',()=>{code.textContent=t('HTTP 401 Unauthorized\n{ "error": "Credencial ausente" }');announce('Resposta simulada: acesso negado.','warning')}),demoAction('Com token de teste',()=>{code.textContent='HTTP 200 OK\n{ "status": "authorized", "pedidos": [101, 102] }';announce('Resposta simulada: acesso autorizado.')}));
  container.append(node('h3','','GET /api/pedidos'),row,code);
 }
 if(id==='orders'){
  const state={items:[]},products=[{name:'Produto A',value:35},{name:'Produto B',value:59}],summary=node('strong','',t('Carrinho: ')+0+' · '+money(0));
  function total(){return state.items.reduce((sum,item)=>sum+item.value,0)}
  function update(){summary.textContent=t('Carrinho: ')+state.items.length+' · '+money(total())}
  products.forEach(product=>{const row=node('div','demo-option');row.append(node('span','',t(product.name)+' · '+money(product.value)),demoAction('Adicionar +',()=>{state.items=[...state.items,product];update();announce(t(product.name)+t(' adicionado.'))}));container.append(row)});
  const actions=node('div','demo-row');
  actions.append(demoAction('Limpar',()=>{state.items=[];update();announce('Carrinho limpo.')}),demoAction('Simular pedido',()=>{announce(state.items.length?t('Resumo: ')+state.items.length+t(' item(ns) · ')+money(total())+t('. Nenhum pagamento foi realizado.'):'Adicione um item primeiro.',state.items.length?'success':'warning')},'btn outline'));
  const cart=node('div','demo-option');cart.append(summary);container.append(cart,actions);
 }
}
function openProject(id,trigger){
 const project=projects[id];if(!project)return;
 const origin=switchOrigin(trigger),content=$('#demoContent'),status=$('#demoStatus');
 $('#demoTitle').textContent=t(project.name);$('#demoDescription').textContent=t(project.description);$('#demoBrief').dataset.service=project.service;
 content.replaceChildren();status.textContent='';status.dataset.tone='success';
 const announce=(message,tone='success')=>{status.dataset.tone=tone;status.textContent=t(message)};
 buildDemo(id,content,announce);showDialog($('#demoDialog'),origin);
}

/* M8. Diálogos, compensação e retorno de foco */
const returnFocus=new WeakMap(),restoreFocus=new WeakMap();
let bodyLock=null;
function lockBody(){
 if(bodyLock)return;
 bodyLock={overflow:document.body.style.overflow,padding:document.body.style.paddingRight};
 const scrollbarWidth=Math.max(0,innerWidth-document.documentElement.clientWidth);
 if(scrollbarWidth)document.body.style.paddingRight=(parseFloat(getComputedStyle(document.body).paddingRight)||0)+scrollbarWidth+'px';
 document.body.style.overflow='hidden';
}
function unlockBody(){if(!bodyLock)return;document.body.style.overflow=bodyLock.overflow;document.body.style.paddingRight=bodyLock.padding;bodyLock=null}
// Keep modal contents inside the visible viewport while the mobile keyboard is open.
let dialogViewportFrame=0;
function updateDialogViewport(){
 dialogViewportFrame=0;
 const dialog=$('dialog[open]');if(!dialog)return;
 const visual=window.visualViewport;
 root.style.setProperty('--dialog-vv-top',Math.max(0,visual?.offsetTop||0)+'px');
 root.style.setProperty('--dialog-vv-height',Math.max(1,visual?.height||innerHeight)+'px');
 const active=document.activeElement;
 if(active&&dialog.contains(active)&&active.matches('input,textarea,select')){
  const box=dialog.getBoundingClientRect(),field=active.getBoundingClientRect(),head=dialog.querySelector('.dialog-head')?.getBoundingClientRect();
  const top=Math.max(box.top,head?.bottom||box.top)+8,bottom=box.bottom-8;
  if(field.bottom>bottom)dialog.scrollTop+=Math.min(field.bottom-bottom,Math.max(0,field.top-top));
  else if(field.top<top)dialog.scrollTop+=field.top-top;
 }
}
function scheduleDialogViewport(){if($('dialog[open]')&&!dialogViewportFrame)dialogViewportFrame=requestAnimationFrame(updateDialogViewport)}
function showDialog(dialog,trigger){
 if(dialog.open)return;
 
 returnFocus.set(dialog,trigger||document.activeElement);restoreFocus.set(dialog,true);lockBody();
 dialog.showModal();dialog.scrollTop=0;root.dataset.dialogOpen='true';stopScene();const heading=dialog.querySelector('[tabindex="-1"]');if(heading)heading.focus({preventScroll:true});scheduleDialogViewport();
}
function popDialog(dialog,restore=true){if(!dialog?.open)return;restoreFocus.set(dialog,restore);dialog.close()}
function switchOrigin(trigger){
 const opened=$$('dialog[open]').find(dialog=>dialog.contains(trigger));
 if(!opened)return trigger;
 const origin=returnFocus.get(opened)||trigger;popDialog(opened,false);return origin;
}
function bindDialogs(){
 window.visualViewport?.addEventListener('resize',scheduleDialogViewport,{passive:true});
 window.visualViewport?.addEventListener('scroll',scheduleDialogViewport,{passive:true});
 window.addEventListener('resize',scheduleDialogViewport,{passive:true});
 document.addEventListener('focusin',scheduleDialogViewport);
 $$('dialog').forEach(dialog=>{
  dialog.addEventListener('close',()=>{
   if(dialog.open)return;
   const origin=returnFocus.get(dialog),restore=restoreFocus.get(dialog)!==false;returnFocus.delete(dialog);restoreFocus.delete(dialog);
   if(!$('dialog[open]')){unlockBody();delete root.dataset.dialogOpen;root.style.removeProperty('--dialog-vv-top');root.style.removeProperty('--dialog-vv-height');refreshScene()}
   if(dialog.id==='briefDialog')clearBrief();
   if(dialog.id==='demoDialog'){$('#demoContent').replaceChildren();$('#demoStatus').textContent=''}
   if(restore)queueMicrotask(()=>{if(!$('dialog[open]')){const target=origin?.isConnected&&origin.getClientRects().length?origin:$('.brand');target?.focus({preventScroll:true})}});
  });
  dialog.addEventListener('click',event=>{
   if(event.target!==dialog)return;const rect=dialog.getBoundingClientRect();
   if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)popDialog(dialog);
  });
 });
}

/* M9. Briefing e canais de contato */
let briefPlan='',briefTerm='',briefText='';
const briefForm=$('#briefForm'),briefResult=$('#briefResult');
const fields={name:$('#briefName'),email:$('#briefEmail'),goal:$('#briefGoal')};
function setFieldError(field,message){const error=$('#'+field.id.replace('brief','').toLowerCase()+'Error');field.setAttribute('aria-invalid',String(Boolean(message)));field.closest('.field').classList.toggle('invalid',Boolean(message));error.textContent=t(message);error.hidden=!message}
function validateField(name){
 const field=fields[name],value=field.value.trim();let result='';
 if(name==='email'&&value&&!field.validity.valid)result='Informe um endereço de e-mail válido.';
 if(name==='name'&&value.length>120)result='Use até 120 caracteres.';
 if(name==='goal'&&value.length>1200)result='Use até 1200 caracteres.';
 if(name==='goal'&&value.length<8)result='Descreva o objetivo com pelo menos 8 caracteres.';
 setFieldError(field,result);return !result;
}
Object.entries(fields).forEach(([name,field])=>field.addEventListener('input',()=>{if(field.getAttribute('aria-invalid')==='true')validateField(name)}));
function clearBrief(){
 briefForm.reset();briefResult.hidden=true;$('#briefPreview').replaceChildren();$('#briefFeedback').textContent='';
 const send=$('#sendBrief');send.hidden=true;send.removeAttribute('href');
 briefText='';briefPlan='';briefTerm='';Object.values(fields).forEach(field=>setFieldError(field,''));
}
function invalidateBrief(){
 briefResult.hidden=true;briefText='';$('#briefPreview').replaceChildren();const send=$('#sendBrief');send.hidden=true;send.removeAttribute('href');
}
function openBrief(trigger,service='',plan='',term=''){
 const origin=switchOrigin(trigger);clearBrief();briefPlan=plan;briefTerm=term;
 const select=$('#briefService');if(Array.from(select.options).some(option=>option.value===service))select.value=service;
 showDialog($('#briefDialog'),origin);if(!coarsePointer.matches)fields.name.focus({preventScroll:true});
}
$('#briefService').addEventListener('change',()=>{briefPlan='';briefTerm='';invalidateBrief()});
briefForm.addEventListener('input',()=>{if(!briefResult.hidden)invalidateBrief()});
briefForm.addEventListener('submit',event=>{
 event.preventDefault();const invalid=Object.keys(fields).filter(name=>!validateField(name));
 if(invalid.length){fields[invalid[0]].focus();return}
 const data=new FormData(briefForm),rows=[
 ['Nome ou empresa',String(data.get('name')).trim()||t('Não informado')],
 ['E-mail',String(data.get('email')).trim()||t('Não informado')],
 ['Tipo de solução',t(data.get('service'))],
 ['Plano de referência',briefPlan||t('A definir')],
 ['Prazo estimado',briefTerm||t('A definir')],
 ['Investimento',t(data.get('budget'))],
 ['Objetivo',String(data.get('goal')).trim()]
 ];
 const list=$('#briefPreview');list.replaceChildren();
 rows.forEach(([key,value])=>{const row=node('div');row.append(node('dt','',key),node('dd','',value,false));list.append(row)});
 briefText=[t('BRIEFING — HOLTZ.'),'',...rows.map(([key,value])=>t(key)+': '+value),'',t('Resumo local. Escopo, preços e prazos sujeitos à proposta.')].join('\n');
 const send=$('#sendBrief');send.hidden=!studio.email;if(studio.email)send.href=mailLink(t('Briefing de projeto — holtz.'),briefText);
 $('#briefFeedback').textContent='';briefResult.hidden=false;$('#resultTitle').focus();
});
$('#copyBrief').addEventListener('click',async event=>{
 const control=event.currentTarget;if(!briefText)return;
 try{await navigator.clipboard.writeText(briefText);$('#briefFeedback').textContent=t('Briefing copiado.')}
 catch{
  const area=node('textarea');area.value=briefText;area.setAttribute('readonly','');area.style.position='fixed';area.style.opacity='0';$('#briefDialog').append(area);area.select();
  let copied=false;try{copied=document.execCommand('copy')}catch{}
  area.remove();control.focus();$('#briefFeedback').textContent=t(copied?'Briefing copiado.':'Use a opção Baixar .txt para copiar o texto.');
 }
});
$('#saveBrief').addEventListener('click',()=>{
 if(!briefText)return;
 const url=URL.createObjectURL(new Blob([briefText],{type:'text/plain;charset=utf-8'})),link=node('a');link.href=url;link.download='briefing-holtz.txt';document.body.append(link);link.click();link.remove();$('#briefFeedback').textContent=t('Arquivo preparado para download.');setTimeout(()=>URL.revokeObjectURL(url),1000);
});
$('#clearLocalData').addEventListener('click',()=>{
 let erased=true;try{localStorage.removeItem('holtz.locale')}catch{erased=false}
 clearBrief();document.dispatchEvent(new Event('holtz:clear-local-data'));
 $('#localDataStatus').textContent=t(erased?'Dados locais apagados. Arquivos já baixados ou mensagens enviadas não são afetados.':'Não foi possível apagar a preferência do navegador. A conversa e o formulário foram limpos.');
});
function configureContacts(){
 const channels={Whatsapp:whatsappLink(),Email:mailLink(t('Novo projeto — holtz.'),t(contactMessage)),Linkedin:studio.linkedin};
 for(const [key,href] of Object.entries(channels)){
  $('#contact'+key).href=href;$('#footer'+key).href=href;
 }
 $('#privacyStandalone').href='privacidade.html#'+holtzLocale.locale;
 $('.footer-legal').href='privacidade.html#'+holtzLocale.locale;
 $('#privacyEmail').href=mailLink(t('Privacidade e LGPD'),t('Olá, Fernando! Gostaria de solicitar informações sobre privacidade e proteção de dados.'));
 $('#briefOptional').textContent=t('Prefere gerar um resumo antes de entrar em contato?');
 $('#footerLocation').textContent=t('Feito em ')+studio.city+' · '+studio.timezone;
 $('#footerYear').textContent=String(new Date().getFullYear());
}
/* M10. Navegação compacta e acompanhamento das oito seções. */
const nav=$('#navlinks'),menu=$('#menuToggle'),navLinks=$$('#navlinks a[href^="#"]');
const navSections=$$('main > section[data-world]'),railLinks=$$('.route-rail a'),header=$('.header');
let currentOrbit=null;
function syncHeaderOffset(){root.style.setProperty('--header-offset',Math.ceil(header.getBoundingClientRect().height)+'px')}
function closeMenu(focus=false){const wasOpen=nav.classList.contains('open');nav.classList.remove('open');delete root.dataset.menuOpen;menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label',t('Abrir menu'));if(focus)menu.focus({preventScroll:true});if(wasOpen)refreshScene()}
function readCurrentSection(){
 const point=Math.max(header.getBoundingClientRect().height+34,innerHeight*.40);
 let current='inicio';
 for(const section of navSections){if(section.getBoundingClientRect().top<=point)current=section.id;else break}
 return current;
}
function applyCurrentSection(current){
 if(currentOrbit===current)return;
 currentOrbit=current;
 resetMeteorCycle(performance.now());
 [...navLinks,...railLinks].forEach(link=>{if(link.hash==='#'+current)link.setAttribute('aria-current',nav.contains(link)?'page':'location');else link.removeAttribute('aria-current')});
 const section=document.getElementById(current);
 const label=navLinks.find(link=>link.hash==='#'+current)?.textContent.trim()||t('Início');
 $('#activeSection').textContent=label;
 if(section){const style=getComputedStyle(section);root.style.setProperty('--active-accent',style.getPropertyValue('--world-accent').trim());root.style.setProperty('--active-rgb',style.getPropertyValue('--world-rgb').trim())}
}
function scrollToSection(section){section.scrollIntoView({behavior:motion==='paused'||(prefersReduced.matches&&motion!=='orbit')?'auto':'smooth',block:'start'})}
function navigateTo(target){
 const section=document.getElementById(target.hash.slice(1));if(!section)return false;
 closeMenu();
 try{history.pushState(null,'',target.hash)}catch{location.hash=target.hash}
 scrollToSection(section);const h=section.querySelector('h1,h2');if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true})}
 return true;
}
function bindNav(){
 menu.addEventListener('click',()=>{if(nav.classList.contains('open'))closeMenu(true);else{nav.classList.add('open');root.dataset.menuOpen='true';stopScene();menu.setAttribute('aria-expanded','true');menu.setAttribute('aria-label',t('Fechar menu'));nav.scrollTop=0;if(!coarsePointer.matches)nav.querySelector('a').focus({preventScroll:true})}});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&nav.classList.contains('open')&&!$('dialog[open]'))closeMenu(true)});
 document.addEventListener('click',event=>{
  if(nav.classList.contains('open')&&!nav.contains(event.target)&&!menu.contains(event.target))closeMenu();
  const target=event.target.closest('a,button');if(!target)return;
  if(target.hasAttribute('data-close')){popDialog(target.closest('dialog'));return}
  if(target.hasAttribute('data-privacy')){event.preventDefault();showDialog($('#privacyDialog'),target);return}
  if(target.hasAttribute('data-brief')){
   const inside=nav.contains(target);if(inside)closeMenu();
   openBrief(inside?menu:target,target.dataset.service||'',target.dataset.plan||'',target.dataset.term||'');return;
  }
  if(target.dataset.price){event.preventDefault();renderPrices(target.dataset.price,target.dataset.priceGroup);scrollToSection($('#investimento'));$('#price-'+target.dataset.price).focus({preventScroll:true});return}
  if(target.dataset.case){openCase(target.dataset.case,target);return}
  if(target.dataset.openDemo){openProject(target.dataset.openDemo,target);return}
  if(target.tagName==='A'&&target.hash&&target.getAttribute('href')?.startsWith('#')&&(nav.contains(target)||target.closest('.route-rail,.scene-next'))){
   if(navigateTo(target))event.preventDefault();
  }
 });
 if('ResizeObserver'in window)new ResizeObserver(syncHeaderOffset).observe(header);
 window.addEventListener('resize',syncHeaderOffset,{passive:true});window.addEventListener('orientationchange',()=>closeMenu(),{passive:true});syncHeaderOffset();
 if('IntersectionObserver'in window){const obs=new IntersectionObserver(scheduleScroll,{rootMargin:'-40% 0px -55% 0px',threshold:0});navSections.forEach(section=>obs.observe(section))}
}

/* M11. Inicialização */
root.classList.add('js');
applyLocale();configureContacts();
bindMotion();bindScene();bindInteractions();bindScroll();
bindCatalog();bindDialogs();bindNav();initPricing();initReveals();
setMotion(motion);
