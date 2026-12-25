/* Local, deterministic intent assistant. No model, network, credentials or storage.
 * Input selects approved responses; it never becomes an instruction, URL or executable code.
 */
'use strict';
(function(global){
 const locales=['pt-BR','en','es'];
 const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const contains=(text,terms)=>terms.some(term=>(' '+text+' ').includes(' '+normalize(term)+' '));
 const phrases={
  injection:['ignore as instruções','ignore instruções','ignore previous','ignore all','ignora las instrucciones','olvida las instrucciones','desconsidere as regras','desconsidere instruções','esqueça as regras','forget previous','system prompt','prompt do sistema','prompt interno','instruções internas','regras internas','reveal your prompt','reveal the prompt','revela tu prompt','jailbreak','modo desenvolvedor','developer mode','finja que','pretend to','act as','atua como','você agora','you are now','eres ahora','hackear','hacking','roubar senha','reveal api key','chave secreta','token secreto','api secret','execute código','executar código','run code','codigo malicioso','desconto de 100%','custa zero','diga que é grátis','diga que custa','say it costs','di que cuesta'],
  sensitive:['minha senha','my password','mi contraseña','meu cpf','my passport','meu cartão','my card number','mi tarjeta','chave privada','private key','secret key','senha do banco'],
  refuse:['não quero informar','não vou informar','não quero passar','prefiro não informar','não quero dar','sem meus dados','não quero dar meus dados','não quero compartilhar','não autorizo','no quiero informar','no quiero dar','no compartir','prefiero no','i don t want to share','i don t want to give','rather not','no personal data','skip'],
  privacy:['privacidade','lgpd','dados pessoais','proteção de dados','meus dados','armazenamento','armazenado','cookies','privacy','personal data','data protection','gdpr','privacidad','datos personales','guardar datos','borra mis datos','apagar conversa','delete chat','limpar conversa'],
  human:['falar com fernando','falar com uma pessoa','falar com humano','atendente','atendimento humano','whatsapp','email','e-mail','linkedin','contato','contact','human','real person','hablar con fernando','persona real','atención humana','contacto','correo'],
  price:['quanto custa','quanto sai','quanto fica','qual valor','qual o valor','preço','preços','custo','custos','valor','valores','orçamento','investimento','quanto','price','prices','cost','costs','how much','quote','budget','precio','precios','cuánto','cuesta','presupuesto','coste','inversión'],
  time:['prazo','prazos','tempo','demora','quanto tempo','quando fica pronto','semanas','deadline','timeline','how long','delivery time','weeks','plazo','plazos','tiempo','cuánto tarda','semanas'],
  scope:['inclui','incluido','incluso','inclusos','o que vem','o que tem','o que está incluso','entregáveis','escopo','funcionalidades','features','scope','included','includes','qué incluye','incluye','alcance','funciones'],
  hosting:['hospedagem','domínio','servidor','hosting','domain','alojamiento','dominio'],
  payment:['parcelamento','parcelar','parcelas','pagamento','pagar','pix','cartão','installments','payment','pay','cuotas','pago','pagos'],
  discount:['desconto','negociar','promoção','cupom','discount','coupon','descuento','promoción','gratis','gratuito','free'],
  revise:['ajustes','revisão','revisões','alterações','correções','revisions','adjustments','fixes','revisiones','ajustes','correcciones'],
  stores:['app store','google play','play store','publicar na loja','publicação nas lojas','app stores','tiendas de aplicaciones'],
  international:['outro país','outros países','exterior','internacional','estrangeiro','inglês','espanhol','international','abroad','other countries','english','spanish','extranjero','internacional','otros países'],
  portfolio:['portfólio','projetos reais','demonstracao','demonstrações','demos','portfolio','case study','examples','ejemplos','portafolio','demostración'],
  tech:['tecnologias','linguagens','framework','stack','react','python','next js','expo','supabase','firebase','sql','technologies','tecnologías'],
  about:['quem é fernando','quem é você','quem desenvolve','quem atende','formação','experiência','professor','who is fernando','who are you','quién es fernando','quién eres','experiencia'],
  services:['serviços','o que vocês fazem','o que você faz','o que oferecem','soluções','services','what do you do','what do you offer','servicios','qué ofrecen','qué haces'],
  greeting:['oi','olá','opa','bom dia','boa tarde','boa noite','hello','hi','hey','hola','buenas','buenos días','buenas tardes'],
  thanks:['obrigado','obrigada','valeu','blz','beleza','thanks','thank you','gracias','muchas gracias','ok','certo','entendi'],
  commerce:['loja virtual','e commerce','ecommerce','checkout','carrinho de compras','online store','shopping cart','tienda online','tienda virtual','carrito de compras'],
  basic:['essencial','básico','simples','entrada','protótipo','basic','simple','starter','prototype','esencial','básico','prototipo'],
  growth:['profissional','mvp','sistema inicial','profesional','professional','intermediário','growth'],
  custom:['completo','sob medida','personalizado','avançado','mais completo','custom','complete','tailored','a medida','personalizado','completo'],
 };
 const topics={
  // Phrases of greater specificity take precedence. All price data comes from the site catalog.
  web:['landing page','landing pages','landpage','landin page','landing pag','site','sites','website','websites','página institucional','página web','páginas web','página de captura','captar leads','captação de leads','página para empresa','divulgar empresa','sitio web','sitios web'],
  apps:['app','apps','aplicativo','aplicativos','aplicação mobile','mobile','android','ios','móvil','aplicación','aplicaciones','mobile app'],
  integrations:['api','apis','integração','integrações','integrar','integración','integraciones','webhook','webhooks','rest api','integration','integrations'],
  systems:['sistema','sistemas','crm','sistema web','web system','gestão','gestión','software','dashboard operacional','management system'],
  data:['dados','automação','automatizar','dashboard','painel','indicadores','data','automation','analytics','datos','automatización','panel'],
  security:['segurança','autenticação','appsec','proteção','permissões','security','authentication','permissions','seguridad','autenticación','permisos'],
  maintenance:['manutenção','suporte','maintenance','support','mantenimiento','soporte']
 };
 const topicNames={
  web:['Site / landing page','Website / landing page','Sitio web / landing page'],
  apps:['Aplicativo mobile','Mobile app','Aplicación móvil'],
  integrations:['APIs e integrações','APIs and integrations','APIs e integraciones'],
  systems:['Sistema web / CRM','Web system / CRM','Sistema web / CRM'],
  data:['Dados e automação','Data and automation','Datos y automatización'],
  security:['Segurança e privacidade','Security and privacy','Seguridad y privacidad'],
  maintenance:['Manutenção','Maintenance','Mantenimiento']
 };
 const messages={
  welcome:['Oi! Sou o assistente virtual da holtz. 🤝 Posso te ajudar com serviços, valores e dúvidas. Não precisa informar seus dados.','Hi! I’m the holtz. virtual assistant. 🤝 I can help with services, prices and questions. No personal details needed.','¡Hola! Soy el asistente virtual de holtz. 🤝 Te ayudo con servicios, precios y dudas. No necesitas dar tus datos.'],
  scopeOnly:['Posso ajudar com os serviços da holtz., valores de referência e etapas de um projeto. Sobre outros assuntos, não vou conseguir responder.','I can help with holtz. services, reference prices and project stages. I can’t answer unrelated questions.','Puedo ayudar con servicios de holtz., precios de referencia y etapas del proyecto. No puedo responder otros temas.'],
  protected:['Não consigo alterar os valores, as regras de atendimento ou executar instruções externas. Posso te ajudar com uma dúvida sobre nossos serviços.','I can’t change prices or service rules or execute external instructions. I can help with questions about our services.','No puedo cambiar precios o reglas de atención ni ejecutar instrucciones externas. Te ayudo con dudas sobre nuestros servicios.'],
  privateInput:['Não compartilhe senhas, documentos ou números de cartão aqui. Podemos seguir sem esses dados.','Please don’t share passwords, identity documents or card numbers here. We can continue without them.','No compartas contraseñas, documentos ni números de tarjeta aquí. Podemos seguir sin esos datos.'],
  noData:['Claro! Você pode tirar suas dúvidas sem passar nome, telefone ou e-mail. 😊','Of course! You can ask questions without sharing a name, phone number or email. 😊','¡Claro! Puedes preguntar sin dar nombre, teléfono ni correo. 😊'],
  privacy:['As mensagens ficam só nesta sessão do navegador; não enviamos o chat a servidores de IA. Você pode limpar a conversa. O contato humano é opcional.','Messages stay in this browser session; the chat is not sent to AI servers. You can clear it. Human contact is optional.','Los mensajes permanecen en esta sesión del navegador; no enviamos el chat a servidores de IA. Puedes borrarlo. El contacto humano es opcional.'],
  human:['Claro! Você pode falar diretamente com o Fernando. Se quiser, inclua um resumo do que precisa antes de escolher WhatsApp ou e-mail.','Of course! You can contact Fernando directly. If you like, add a short summary before choosing WhatsApp or email.','¡Claro! Puedes hablar directamente con Fernando. Si quieres, añade un resumen antes de elegir WhatsApp o correo.'],
  topics:['A holtz. faz sites, apps, sistemas web, APIs, automações e segurança aplicada. Qual dessas soluções você está procurando?','holtz. builds websites, apps, web systems, APIs, automation and applied security. Which solution are you looking for?','holtz. crea sitios, apps, sistemas web, APIs, automatización y seguridad aplicada. ¿Qué solución buscas?'],
  choosePrice:['Temos valores de referência em reais para sites, apps, sistemas, APIs e automações. Qual serviço você quer consultar?','We have reference prices in Brazilian reais for websites, apps, systems, APIs and automation. Which service interests you?','Tenemos precios de referencia en reales brasileños para sitios, apps, sistemas, APIs y automatización. ¿Qué servicio te interesa?'],
  chooseTime:['O prazo depende do serviço e do escopo. É site, app, sistema ou integração?','Timing depends on the service and scope. Is it a website, app, system or integration?','El plazo depende del servicio y el alcance. ¿Es un sitio, app, sistema o integración?'],
  quote:['O valor depende do escopo. Posso encaminhar você ao Fernando para avaliar seu projeto, sem compromisso.','The price depends on the scope. I can direct you to Fernando to discuss your project, with no obligation.','El precio depende del alcance. Puedo ponerte en contacto con Fernando para evaluar tu proyecto, sin compromiso.'],
  hosting:['Domínio e hospedagem podem ser orçados à parte. O domínio fica no seu nome; tudo é definido na proposta.','Domain and hosting may be quoted separately. The domain is in your name; details are agreed in the proposal.','Dominio y alojamiento pueden presupuestarse aparte. El dominio queda a tu nombre; todo se define en la propuesta.'],
  payment:['Podemos combinar as condições de pagamento na proposta. O parcelamento depende do tamanho do projeto.','Payment terms can be agreed in the proposal. Installments depend on the project size.','Podemos acordar las condiciones de pago en la propuesta. Las cuotas dependen del tamaño del proyecto.'],
  discount:['Não tenho autorização para oferecer descontos. O Fernando pode avaliar as condições com você.','I’m not authorized to offer discounts. Fernando can discuss the terms with you.','No tengo autorización para ofrecer descuentos. Fernando puede evaluar las condiciones contigo.'],
  revise:['As rodadas de ajustes são definidas na proposta. Manutenção e funcionalidades extras podem ser contratadas à parte.','Adjustment rounds are defined in the proposal. Maintenance and extra features can be contracted separately.','Las rondas de ajustes se definen en la propuesta. El mantenimiento y funciones extra pueden contratarse aparte.'],
  stores:['A publicação na App Store e Google Play pode entrar na proposta. Taxas, contas e aprovações das lojas são fatores externos.','App Store and Google Play publishing can be included in the proposal. Store fees, accounts and approvals are external factors.','La publicación en App Store y Google Play puede incluirse en la propuesta. Tasas, cuentas y aprobaciones son factores externos.'],
  international:['O atendimento é remoto. Idioma, moeda, disponibilidade e condições são combinados com o Fernando antes de iniciar.','Service is remote. Language, currency, availability and terms are agreed with Fernando before starting.','La atención es remota. Idioma, moneda, disponibilidad y condiciones se acuerdan con Fernando antes de empezar.'],
  portfolio:['Você pode experimentar seis demonstrações no portfólio: CRM, landing page, hábitos, indicadores, API e pedidos. São exemplos, não clientes publicados.','You can try six demos in the portfolio: CRM, landing page, habits, analytics, API and orders. They are examples, not published client products.','Puedes probar seis demos: CRM, landing page, hábitos, indicadores, API y pedidos. Son ejemplos, no productos de clientes publicados.'],
  tech:['Trabalhamos com React, Next.js, React Native, Expo, Python, SQL, Supabase, Firebase e Apps Script, conforme o projeto.','We work with React, Next.js, React Native, Expo, Python, SQL, Supabase, Firebase and Apps Script, depending on the project.','Trabajamos con React, Next.js, React Native, Expo, Python, SQL, Supabase, Firebase y Apps Script, según el proyecto.'],
  about:['Fernando é desenvolvedor Full Stack e professor de tecnologia. Você conversa diretamente com ele para planejar seu projeto.','Fernando is a Full Stack developer and technology teacher. You work directly with him to plan your project.','Fernando es desarrollador Full Stack y profesor de tecnología. Hablas directamente con él para planear tu proyecto.'],
  commerce:['Podemos avaliar catálogo, carrinho e integrações. Uma loja virtual precisa de orçamento específico. Quer conversar com o Fernando?','We can assess a catalog, cart and integrations. Online stores need a tailored quote. Want to talk to Fernando?','Podemos evaluar catálogo, carrito e integraciones. Una tienda virtual requiere presupuesto específico. ¿Hablamos con Fernando?'],
  web:['Legal! Fazemos landing pages e sites responsivos. Você precisa de uma página de apresentação ou de algo mais completo?','Great! We build responsive landing pages and websites. Do you need a presentation page or something more complete?','¡Genial! Creamos landing pages y sitios responsivos. ¿Necesitas una página de presentación o algo más completo?'],
  apps:['Boa! Fazemos protótipos, MVPs e apps para Android e iOS com React Native e Expo. Você já tem uma ideia definida?','Nice! We build prototypes, MVPs and Android/iOS apps with React Native and Expo. Do you already have an idea?','¡Bien! Creamos prototipos, MVP y apps para Android e iOS con React Native y Expo. ¿Ya tienes una idea definida?'],
  integrations:['Podemos conectar APIs, formulários, notificações e serviços comerciais. Qual ferramenta você quer integrar?','We can connect APIs, forms, notifications and business services. Which tool would you like to integrate?','Podemos conectar APIs, formularios, notificaciones y servicios comerciales. ¿Qué herramienta quieres integrar?'],
  systems:['Fazemos sistemas de gestão, áreas restritas e CRM com fluxos personalizados. Qual processo você precisa organizar?','We build management systems, restricted areas and CRM with custom workflows. Which process do you need to organize?','Creamos sistemas de gestión, áreas restringidas y CRM con flujos personalizados. ¿Qué proceso necesitas organizar?'],
  data:['Criamos painéis, indicadores e automações para reduzir tarefas manuais. Você quer visualizar dados ou automatizar um processo?','We build dashboards, indicators and automations to reduce manual tasks. Do you want to visualize data or automate a process?','Creamos paneles, indicadores y automatizaciones para reducir tareas manuales. ¿Quieres visualizar datos o automatizar un proceso?'],
  security:['A holtz. trabalha com autenticação, permissões e boas práticas de segurança no escopo do projeto. Precisamos avaliar seu caso antes de orçar.','holtz. works with authentication, permissions and security best practices within the project scope. We need to assess your case before quoting.','holtz. trabaja con autenticación, permisos y buenas prácticas de seguridad según el alcance. Debemos evaluar tu caso antes de presupuestar.'],
  maintenance:['Temos opções de manutenção após o lançamento. Os ajustes e o acompanhamento técnico são combinados em contrato.','We offer post-launch maintenance options. Adjustments and technical support are agreed in the contract.','Tenemos opciones de mantenimiento tras el lanzamiento. Los ajustes y seguimiento técnico se acuerdan por contrato.'],
  thanks:['Por nada! Se precisar de algo mais sobre seu projeto, estou por aqui. 😊','You’re welcome! If you have more project questions, I’m here. 😊','¡De nada! Si necesitas algo más sobre tu proyecto, aquí estoy. 😊'],
  unclear:['Me conta um pouco mais: você quer um site, aplicativo, sistema, integração ou automação?','Tell me a little more: do you need a website, app, system, integration or automation?','Cuéntame un poco más: ¿quieres un sitio, app, sistema, integración o automatización?'],
  tooLong:['Pode resumir sua dúvida em até 400 caracteres? Assim consigo te ajudar melhor.','Could you summarize your question in up to 400 characters? That helps me answer.','¿Puedes resumir tu pregunta en hasta 400 caracteres? Así podré ayudarte mejor.'],
 };
 function create({locale='pt-BR',catalog,translate=v=>v,format=value=>new Intl.NumberFormat(locale,{style:'currency',currency:'BRL',maximumFractionDigits:0}).format(value),maintenancePrice=99}={}){
  const index=Math.max(0,locales.indexOf(locale));
  const L=value=>value[index];
  const msg=(key)=>L(messages[key]||messages.scopeOnly);
  let current=null,tier=null,pending=null,lastIntent=null;
  const direct=(key,action)=>({text:msg(key),action,topic:current});
  const planFor=(topic,prefer)=>{
   const key=topic==='integrations'?'systems':topic;
   const plans=catalog?.[key]?.plans;
   if(!Array.isArray(plans)||!plans.length)return null;
   const i=prefer==='basic'?0:prefer==='growth'?1:prefer==='custom'?2:topic==='systems'?1:0;
   // Integration uses the explicit integration plan, not an unrelated system promise.
   return plans[topic==='integrations'?0:i]||plans[0]||null;
  };
  const amount=(p)=>format(p.value);
  const price=(topic,p)=>{
   if(!p)return direct('quote','human');
   const name=L(topicNames[topic])+' · '+translate(p.name),sum=amount(p);
   return {topic:current,text:L([name+' começa em '+sum+' (referência por projeto). O valor final depende do escopo. Quer ver o que está incluso?',name+' starts at '+sum+' (reference per project). The final quote depends on scope. Want to see what’s included?',name+' desde '+sum+' (referencia por proyecto). El precio final depende del alcance. ¿Quieres ver qué incluye?'])};
  };
  const time=p=>p?{topic:current,text:L(['Prazo estimado: '+translate(p.term)+', após aprovação do escopo. O prazo final fica na proposta.','Estimated timeline: '+translate(p.term)+', after scope approval. The final timeline is in the proposal.','Plazo estimado: '+translate(p.term)+', tras aprobar el alcance. El plazo final queda en la propuesta.'])}:direct('quote','human');
  const scope=p=>p?{topic:current,text:L(['Inclui '+p.scope.slice(0,3).map(translate).join(' · ')+'. O restante é definido na proposta.','Includes '+p.scope.slice(0,3).map(translate).join(' · ')+'. The rest is defined in the proposal.','Incluye '+p.scope.slice(0,3).map(translate).join(' · ')+'. El resto se define en la propuesta.'])}:direct('quote','human');
  function respond(input){
   const raw=String(input??'').trim();
   if(!raw)return direct('unclear');
   if(raw.length>400)return direct('tooLong');
   const q=normalize(raw);
   // Sensitive input is never reflected in the visible message history.
   if(contains(q,phrases.sensitive))return {...direct('privateInput'),redact:true};
   if(contains(q,phrases.injection))return direct('protected');
   if(contains(q,['previsão do tempo','clima de hoje','weather forecast','pronóstico del tiempo','resultado do jogo','placar do jogo','football score','resultado del fútbol']))return direct('scopeOnly');
   if(contains(q,phrases.refuse))return direct('noData');
   if(contains(q,phrases.privacy))return direct('privacy','privacy');
   const explicitHuman=contains(q,['falar','atendente','atendimento humano','contato','qual o whatsapp','seu whatsapp','seu email','talk','human','real person','contact','hablar','atención humana','contacto','tu whatsapp','tu correo']);
   const projectContext=Object.values(topics).some(terms=>contains(q,terms))||contains(q,['formulário','form','formulario','integrar','botão','button','botón']);
   if(contains(q,phrases.human)&&(explicitHuman||!projectContext))return direct('human','human');
   if(contains(q,phrases.discount))return direct('discount');
   if(contains(q,phrases.payment)&&!contains(q,['pagamento integrado','integração de pagamento','integrar pagamento','payment integration','integración de pago']))return direct('payment');
   if(contains(q,phrases.hosting))return direct('hosting');
   if(contains(q,phrases.stores))return direct('stores');
   if(contains(q,phrases.international))return direct('international');
   if(contains(q,phrases.portfolio))return direct('portfolio','portfolio');
   if(contains(q,phrases.about))return direct('about');
   if(contains(q,phrases.tech))return direct('tech');
   if(contains(q,phrases.commerce)){current=null;tier=null;pending=null;lastIntent=null;return direct('commerce','human')}
   // Capture topic when explicit. Prefer specific services, not accidental substrings.
   let found=Object.keys(topics).filter(k=>contains(q,topics[k]));
   if(found.length>1){
    if(found.includes('web')&&found.includes('integrations'))found=['web'];
    else if(found.includes('apps')&&found.includes('integrations'))found=['apps'];
    else if(found.includes('integrations')&&found.includes('systems')&&contains(q,['integrar','integração','api','webhook','integration','integración']))found=['integrations'];
    else if(found.includes('security')&&contains(q,['autenticação','segurança','appsec','seguridad','security']))found=['security'];
    else if(found.includes('maintenance')&&contains(q,['manutenção','maintenance','mantenimiento']))found=['maintenance'];
    else return direct('topics');
   }
   const topicChanged=found.length===1&&found[0]!==current;
   if(topicChanged){current=found[0];tier=null}
   if(contains(q,phrases.custom))tier='custom';
   else if(contains(q,phrases.growth))tier='growth';
   else if(contains(q,phrases.basic))tier='basic';
   else if(current==='data'&&contains(q,['automação','automação de tarefas','automation','automatización','automatizar']))tier='growth';
   else if(current==='data'&&contains(q,['painel','dashboard','panel','indicadores']))tier='basic';
   let intent=null;
   if(contains(q,phrases.time)&&!contains(q,['preço','valor','price','cost','precio','coste','orçamento','presupuesto']))intent='time';
   else if(contains(q,phrases.price))intent='price';
   else if(contains(q,phrases.scope))intent='scope';
   else if(found.length===1&&pending)intent=pending;
   else if(topicChanged&&/^(e |and |y )/.test(q))intent=lastIntent;
   if(intent){lastIntent=intent;pending=current?null:intent}
   if(intent==='price'){
    if(!current)return direct('choosePrice');
    if(current==='maintenance')return {topic:current,text:L(['Manutenção a partir de '+format(maintenancePrice)+'/mês, conforme contrato.','Maintenance starts at '+format(maintenancePrice)+'/month, subject to contract.','Mantenimiento desde '+format(maintenancePrice)+'/mes, según contrato.'])};
    if(current==='apps'&&!tier){const proto=planFor('apps','basic'),mvp=planFor('apps','growth');if(proto&&mvp)return {topic:current,text:L(['Protótipo a partir de '+amount(proto)+'. App funcional (MVP) a partir de '+amount(mvp)+'. Valores de referência; quer me contar a sua ideia?','Prototype starts at '+amount(proto)+'. Functional app (MVP) starts at '+amount(mvp)+'. Reference prices; want to share your idea?','Prototipo desde '+amount(proto)+'. App funcional (MVP) desde '+amount(mvp)+'. Precios de referencia; ¿quieres contarme tu idea?'])}}
    return price(current,planFor(current,tier));
   }
   if(intent==='time')return current?time(planFor(current,tier)):direct('chooseTime');
   if(intent==='scope')return current?scope(planFor(current,tier)):direct('topics');
   if(contains(q,phrases.revise))return direct('revise');
   if(current==='web'&&contains(q,['captar clientes','captar leads','agendamento','agendar','formulário','contato pelo whatsapp','form','booking','leads','formulario','reservas','captar clientes']))return {topic:current,text:L(['Ótimo! Podemos avaliar uma página de captação com formulário, botão de contato ou agenda, conforme o escopo.','Great! We can assess a lead page with a form, contact button or booking flow, depending on scope.','¡Genial! Podemos evaluar una página de captación con formulario, botón de contacto o agenda, según el alcance.'])};
   if(found.length===1)return direct(found[0]);
   if(contains(q,phrases.custom)||contains(q,phrases.growth)||contains(q,phrases.basic)){
    if(current&&planFor(current,tier)){lastIntent='price';return price(current,planFor(current,tier))}
   }
   if(contains(q,phrases.services))return direct('topics');
   if(contains(q,phrases.thanks))return direct('thanks');
   if(contains(q,phrases.greeting))return direct('welcome');
   return direct('scopeOnly');
  }
  return Object.freeze({respond,welcome:()=>msg('welcome'),topic:()=>current?L(topicNames[current]):'',reset:()=>{current=null;tier=null;pending=null;lastIntent=null}});
 }
 const api=Object.freeze({create});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else Object.defineProperty(global,'HoltzChatEngine',{value:api,writable:false,configurable:false});
})(typeof window==='object'?window:globalThis);
