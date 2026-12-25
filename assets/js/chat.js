/* UI for the local assistant. Conversation exists only in DOM and memory.
 * No analytics, local/session storage, fetch, third-party widget or implicit sharing.
 */
'use strict';
(function(){
 if(typeof HoltzChatEngine==='undefined'||typeof pricing==='undefined'||typeof studio==='undefined'||typeof holtzLocale==='undefined')return;
 const locale=holtzLocale.locale, L=values=>values[Math.max(0,['pt-BR','en','es'].indexOf(engine.locale()))];
 const $chat=id=>document.getElementById(id);
 const engine=HoltzChatEngine.create({locale,catalog:pricing,translate:t,maintenancePrice:Number(document.querySelector('.maintenance')?.dataset.maintenancePrice)||99});
 const ui={
  launch:['Conversar','Chat','Conversar'],
  lang:['Idioma da conversa','Chat language','Idioma del chat'],
  title:['Assistente holtz.','holtz. assistant','Asistente holtz.'],
  subtitle:['Atendimento automatizado · sem IA generativa','Automated service · no generative AI','Atención automatizada · sin IA generativa'],
  close:['Fechar chat','Close chat','Cerrar chat'],
  reset:['Limpar conversa','Clear conversation','Borrar conversación'],
  input:['Qual é sua dúvida?','What’s your question?','¿Cuál es tu duda?'],
  send:['Enviar mensagem','Send message','Enviar mensaje'],
  privacy:['Privacidade e dados','Privacy and data','Privacidad y datos'],
  footer:['A conversa fica nesta página.','Chat stays on this page.','La conversación queda en esta página.'],
  human:['Falar com Fernando','Talk to Fernando','Hablar con Fernando'],
  landing:['Quanto custa uma landing page?','How much is a landing page?','¿Cuánto cuesta una landing page?'],
  apps:['Preço de aplicativo','App pricing','Precio de una app'],
  services:['Quais serviços?','What services?','¿Qué servicios?'],
  handoffTitle:['Fale direto com Fernando','Talk directly to Fernando','Habla directamente con Fernando'],
  handoffText:['Se quiser, edite a mensagem abaixo. Você não precisa fornecer dados pessoais. Nada é enviado automaticamente.','Edit the message below if you like. No personal details required. Nothing is sent automatically.','Si quieres, edita el mensaje. No necesitas dar datos personales. Nada se envía automáticamente.'],
  handoffPlaceholder:['Escreva o objetivo do projeto (opcional).','Write the project goal (optional).','Escribe el objetivo del proyecto (opcional).'],
  whatsapp:['Abrir WhatsApp','Open WhatsApp','Abrir WhatsApp'],
  email:['Abrir e-mail','Open email','Abrir correo'],
  back:['← Voltar ao chat','← Back to chat','← Volver al chat'],
  redacted:['Mensagem sensível não registrada.','Sensitive message not retained.','Mensaje sensible no registrado.'],
  portfolio:['Ver portfólio','View portfolio','Ver portafolio'],
  contactGeneric:['Oi, Fernando! Vim pelo site holtz. e quero conversar sobre um projeto.','Hi Fernando! I came from the holtz. website and would like to discuss a project.','¡Hola, Fernando! Vengo de holtz. y quiero hablar sobre un proyecto.'],
  subject:['Novo contato — holtz.','New inquiry — holtz.','Nuevo contacto — holtz.'],
  projectType:['Interesse: ','Interest: ','Interés: ']
 };
 const textOf=key=>L(ui[key]);
 const panel=$chat('holtzChat'),launcher=$chat('chatLauncher'),log=$chat('chatLog'),form=$chat('chatForm'),input=$chat('chatInput'),quick=$chat('chatQuick'),handoff=$chat('chatHandoff'),body=$chat('chatBody'),handoffInput=$chat('chatHandoffText');
 const viewport=typeof HoltzChatViewport==='undefined'?null:HoltzChatViewport.attach(window,panel,log,handoff,handoffInput);
 const isTouch=()=>window.matchMedia('(hover: none) and (pointer: coarse)').matches;
 // Opening the chat on a phone should not summon the keyboard before the visitor wants to type.
 const focusEditor=(editor,typing=false)=>(typing||!isTouch()?editor:panel).focus({preventScroll:true});
 const setText=(id,key)=>{$chat(id).textContent=textOf(key)};
 function attr(id,name,key){$chat(id).setAttribute(name,textOf(key))}
 function syncLanguage(){
 panel.lang=engine.locale();$chat('chatLocale').value=engine.locale();attr('chatLocale','aria-label','lang');attr('chatLocale','title','lang');
 setText('chatLauncherLabel','launch');setText('chatTitle','title');setText('chatSubtitle','subtitle');
 attr('chatClose','aria-label','close');attr('chatClose','title','close');attr('chatReset','aria-label','reset');attr('chatReset','title','reset');
 attr('chatInput','placeholder','input');attr('chatInput','aria-label','input');attr('chatSend','aria-label','send');attr('chatSend','title','send');
 setText('chatPrivacy','privacy');setText('chatFooter','footer');setText('chatHuman','human');
 setText('chatHandoffTitle','handoffTitle');setText('chatHandoffInfo','handoffText');attr('chatHandoffText','aria-label','handoffPlaceholder');attr('chatHandoffText','placeholder','handoffPlaceholder');
 setText('chatWhatsApp','whatsapp');setText('chatEmail','email');setText('chatBack','back');
 }
 syncLanguage();
 function safeElement(tag,className,label){const element=document.createElement(tag);if(className)element.className=className;if(label!==undefined)element.textContent=label;return element}
 function message(text,kind){
  const row=safeElement('div','chat-message chat-'+kind,text);if(kind==='bot')row.lang=engine.locale();log.append(row);
  // Memory is bounded. We never persist transcripts in browser storage.
  while(log.children.length>40)log.firstElementChild.remove();
  log.scrollTop=log.scrollHeight;
 }
 function showQuick(keys=['landing','apps','services']){
  quick.replaceChildren();
  keys.forEach(key=>{
   const label=textOf(key),button=safeElement('button','chat-chip',label);button.type='button';
   button.addEventListener('click',()=>send(label));quick.append(button);
  });
 }
 function actionButtons(action){
  quick.replaceChildren();
  const add=(label,callback)=>{const b=safeElement('button','chat-chip',label);b.type='button';b.addEventListener('click',callback);quick.append(b)};
  if(action==='human')add(textOf('human'),openHandoff);
  if(action==='privacy')add(textOf('privacy'),()=>{$chat('chatPrivacy').click()});
  if(action==='portfolio'){
   const link=safeElement('a','chat-chip',textOf('portfolio'));link.href='#portfolio';link.addEventListener('click',()=>closeChat(false));quick.append(link);
  }
  if(!quick.childElementCount)quick.hidden=true;else quick.hidden=false;
 }
 function send(value,typing=false){
  const raw=String(value??'').trim();if(!raw)return;
  // Raw input never reaches innerHTML, attributes, markup, network requests or a model.
  const previous=engine.locale(),response=engine.respond(raw);
  if(previous!==engine.locale())syncLanguage();
  message(response.redact?textOf('redacted'):raw.slice(0,400),'user');
  message(response.text,'bot');input.value='';
  actionButtons(response.action);if(previous!==engine.locale()&&!response.action){showQuick();quick.hidden=false}focusEditor(input,typing);viewport?.schedule();
 }
 function reset(){
  engine.reset();log.replaceChildren();input.value='';handoffInput.value='';
  showQuick();quick.hidden=false;handoff.hidden=true;body.hidden=false;form.hidden=false;
  message(engine.welcome(),'bot');
 }
 // Only the visitor's reviewed handoff text, never the conversation log, goes into a contact link.
 function updateHandoffLinks(){
  const text=handoffInput.value.trim().slice(0,400)||textOf('contactGeneric');
  const wa=$chat('chatWhatsApp'),email=$chat('chatEmail');
  wa.href='https://wa.me/'+studio.whatsapp+'?text='+encodeURIComponent(text);
  email.href='mailto:'+studio.email+'?subject='+encodeURIComponent(textOf('subject'))+'&body='+encodeURIComponent(text);
 }
 function openHandoff(){
  body.hidden=true;form.hidden=true;handoff.hidden=false;
  handoffInput.value=textOf('contactGeneric')+(engine.topic()?'\n'+textOf('projectType')+engine.topic(): '');
  updateHandoffLinks();focusEditor(handoffInput);viewport?.schedule();
 }
 function back(){
  handoff.hidden=true;body.hidden=false;form.hidden=false;focusEditor(input);log.scrollTop=log.scrollHeight;viewport?.schedule();
 }
 function openChat(){
  if(typeof closeMenu==='function')closeMenu();
  launcher.hidden=true;launcher.setAttribute('aria-expanded','true');panel.hidden=false;document.documentElement.dataset.chatOpen='true';if(typeof refreshScene==='function')refreshScene();
  viewport?.open();focusEditor(handoff.hidden?input:handoffInput);log.scrollTop=log.scrollHeight;
 }
 function closeChat(focus=true){
  panel.hidden=true;viewport?.close();delete document.documentElement.dataset.chatOpen;if(typeof refreshScene==='function')refreshScene();launcher.hidden=false;launcher.setAttribute('aria-expanded','false');if(focus)launcher.focus({preventScroll:true});
 }
 launcher.addEventListener('click',openChat);
 $chat('menuToggle').addEventListener('click',()=>{if(!panel.hidden&&$chat('menuToggle').getAttribute('aria-expanded')==='true')closeChat(false)});
 $chat('chatLocale').addEventListener('change',e=>{
  engine.setLocale(e.currentTarget.value);syncLanguage();showQuick();quick.hidden=false;
  message(engine.welcome(),'bot');if(!handoff.hidden)updateHandoffLinks();viewport?.schedule();
 });
 $chat('chatClose').addEventListener('click',()=>closeChat());
 document.addEventListener('holtz:clear-local-data',()=>{reset();$chat('chatWhatsApp').removeAttribute('href');$chat('chatEmail').removeAttribute('href');viewport?.schedule()});
 $chat('chatReset').addEventListener('click',()=>{reset();focusEditor(input);viewport?.schedule()});
 $chat('chatHuman').addEventListener('click',openHandoff);
 $chat('chatBack').addEventListener('click',back);
 handoffInput.addEventListener('input',updateHandoffLinks);
 // Preserve input focus while tapping Send, so the keyboard need not close/reopen between messages.
 $chat('chatSend').addEventListener('pointerdown',event=>{if(document.activeElement===input&&event.isPrimary)event.preventDefault()});
 form.addEventListener('submit',event=>{event.preventDefault();send(input.value,true)});
 panel.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();closeChat()}});
 reset();launcher.hidden=false;
})();
