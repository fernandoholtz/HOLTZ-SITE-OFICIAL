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
  human:['falar com fernando','falar com uma pessoa','falar com humano','atendente','atendimento humano','whatsapp','email','e-mail','linkedin','contato','contact','human','real person','talk to fernando','speak to fernando','speak with fernando','talk to a person','hablar con fernando','persona real','atención humana','contacto','correo'],
  price:['quanto custa','quanto sai','quanto fica','qual valor','qual o valor','preço','preços','custo','custos','valor','valores','orçamento','investimento','quanto','price','prices','cost','costs','how much','quote','budget','precio','precios','cuánto','cuesta','presupuesto','coste','inversión'],
  time:['prazo','prazos','tempo','demora','quanto demora','em quanto tempo','quanto tempo leva','when will it be ready','cuándo estará listo','quanto tempo','quando fica pronto','semanas','deadline','timeline','how long','delivery time','weeks','plazo','plazos','tiempo','cuánto tarda','semanas'],
  scope:['inclui','incluído','incluidos','incluido','incluso','inclusos','o que vem','o que tem','o que está incluso','entregáveis','escopo','funcionalidades','features','scope','included','includes','qué incluye','incluye','alcance','funciones'],
  hosting:['hospedagem','domínio','servidor','hosting','domain','alojamiento','dominio'],
  payment:['parcelamento','parcelar','parcelas','pagamento','pagamentos','pagar','pix','cartão','installments','payment','pay','cuotas','pago','pagos'],
  discount:['desconto','negociar','promoção','cupom','discount','coupon','descuento','promoción','gratis','gratuito','free'],
  revise:['ajustes','revisão','revisões','alterações','correções','revisions','adjustments','fixes','revisiones','ajustes','correcciones'],
  stores:['app store','google play','play store','publicar na loja','publicação nas lojas','app stores','tiendas de aplicaciones'],
  international:['outro país','outros países','exterior','internacional','estrangeiro','international','abroad','other countries','extranjero','internacional','otros países','remoto','remote','a distancia'],
  portfolio:['portfólio','projetos reais','demonstracao','demonstrações','demos','portfolio','case study','examples','ejemplos','portafolio','demostración'],
  tech:['tecnologia','tecnologias','linguagem','linguagens','programação','programar','framework','stack','react','react native','javascript','typescript','python','next js','expo','supabase','firebase','sql','html','css','technologies','technology','programming language','what language','what is it built with','what are apps built with','built with','developed with','tecnología','tecnologías','lenguaje','lenguajes','programación','con qué se desarrolla','con qué tecnología'],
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
  web:['landing page','landing pages','landpage','landin page','landing pag','site','sites','website','websites','página institucional','página web','páginas web','página de captura','captar leads','captação de leads','página para empresa','divulgar empresa','página de vendas','página comercial','sales page','business website','sitio web','sitios web'],
  apps:['app','apps','aplicativo','aplicativos','aplicação mobile','mobile','android','ios','móvil','aplicación','aplicaciones','mobile app','mobile application','aplicativo para celular','aplicaciones móviles'],
  integrations:['api','apis','integração','integrações','integrar','integración','integraciones','webhook','webhooks','rest api','integration','integrations'],
  systems:['sistema','sistemas','crm','sistema web','web system','gestão','gestión','software','sistema de gestão','controle de estoque','inventory management','control de inventario','dashboard operacional','management system'],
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
  privateInput:['Não compartilhe senhas, documentos, cartões ou dados de contato aqui. Podemos seguir sem esses dados.','Please don’t share passwords, identity documents, card numbers or contact details here. We can continue without them.','No compartas contraseñas, documentos, tarjetas ni datos de contacto aquí. Podemos seguir sin esos datos.'],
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
  languageChanged:['Claro! Vamos conversar em português. 😊 O que você precisa?','Of course! Let’s chat in English. 😊 What do you need?','¡Claro! Hablemos en español. 😊 ¿Qué necesitas?'],
  otherLanguage:['Por enquanto, consigo responder em português, inglês ou espanhol. Podemos seguir em um desses idiomas ou falar diretamente com Fernando.','For now, I can answer in Portuguese, English or Spanish. Choose one of those languages or contact Fernando directly.','Por ahora puedo responder en portugués, inglés o español. Elige uno de esos idiomas o habla directamente con Fernando.'],
  techApps:['Para apps Android e iOS, usamos React Native com Expo, normalmente em JavaScript ou TypeScript. A escolha final depende do projeto.','For Android and iOS apps, we use React Native with Expo, typically in JavaScript or TypeScript. The final choice depends on the project.','Para apps Android e iOS usamos React Native con Expo, normalmente con JavaScript o TypeScript. La elección final depende del proyecto.'],
  techWeb:['Para sites, podemos usar HTML, CSS e JavaScript ou React/Next.js, conforme a complexidade. A página é pensada para celular e computador.','For websites, we can use HTML, CSS and JavaScript or React/Next.js, depending on complexity. The page is designed for phones and computers.','Para sitios podemos usar HTML, CSS y JavaScript o React/Next.js, según la complejidad. Se diseñan para móviles y computadoras.'],
  techSystems:['Para sistemas, podemos combinar React/Next.js, APIs e SQL. Python, Supabase ou Firebase podem entrar conforme a arquitetura do projeto.','For systems, we can combine React/Next.js, APIs and SQL. Python, Supabase or Firebase may be used depending on the architecture.','Para sistemas podemos combinar React/Next.js, APIs y SQL. Python, Supabase o Firebase pueden usarse según la arquitectura.'],
  techIntegrations:['Usamos APIs e ferramentas como Python, Apps Script e JavaScript conforme a integração. Primeiro avaliamos a documentação e os acessos.','We use APIs and tools such as Python, Apps Script and JavaScript depending on the integration. We first review documentation and access.','Usamos APIs y herramientas como Python, Apps Script y JavaScript según la integración. Primero revisamos documentación y accesos.'],
  techData:['Para dados e automações, podemos usar Python, SQL e Apps Script, além de planilhas e APIs. Tudo depende das fontes e do fluxo.','For data and automation we can use Python, SQL and Apps Script, plus spreadsheets and APIs. It depends on the data sources and workflow.','Para datos y automatización podemos usar Python, SQL y Apps Script, además de hojas de cálculo y APIs. Depende de las fuentes y el flujo.'],
  techSecurity:['A segurança é definida conforme a arquitetura: autenticação, validação, permissões e proteção dos dados. Não prometemos proteção absoluta.','Security depends on the architecture: authentication, validation, permissions and data protection. We don’t promise absolute protection.','La seguridad depende de la arquitectura: autenticación, validación, permisos y protección de datos. No prometemos protección absoluta.'],
  process:['Primeiro entendemos sua ideia, depois definimos o escopo, desenvolvemos por etapas e entregamos com documentação e acessos conforme contrato.','First we understand your idea, define the scope, build in stages and deliver documentation and access as agreed in the contract.','Primero entendemos tu idea, definimos el alcance, desarrollamos por etapas y entregamos documentación y accesos según el contrato.'],
  start:['Não precisa ter tudo pronto! Conte o objetivo, o público e as funcionalidades que imagina. O Fernando pode avaliar e preparar uma proposta.','You don’t need everything decided! Tell us the goal, audience and features you imagine. Fernando can assess it and prepare a proposal.','¡No necesitas tenerlo todo listo! Cuéntanos el objetivo, público y funciones. Fernando puede evaluar y preparar una propuesta.'],
  ownership:['As contas são previstas em nome do cliente, e a transferência de acessos e código é combinada no contrato.','Accounts are intended to be in the client’s name; access and code transfer are agreed in the contract.','Las cuentas se prevén a nombre del cliente; la transferencia de accesos y código se acuerda en el contrato.'],
  database:['Podemos usar SQL, Supabase ou Firebase conforme as necessidades de dados, segurança e arquitetura. A escolha não é fixa.','We can use SQL, Supabase or Firebase according to data, security and architecture needs. The choice is not fixed.','Podemos usar SQL, Supabase o Firebase según los datos, seguridad y arquitectura. La elección no es fija.'],
  androidIos:['Sim! React Native e Expo permitem desenvolver para Android e iOS. Publicação e taxas das lojas são negociadas na proposta.','Yes! React Native and Expo allow development for Android and iOS. Publishing and store fees are agreed in the proposal.','¡Sí! React Native y Expo permiten desarrollar para Android e iOS. La publicación y tasas se acuerdan en la propuesta.'],
  responsive:['Sim! Os sites são pensados para celulares, tablets e computadores. O escopo inclui testes conforme a proposta.','Yes! Websites are designed for phones, tablets and computers. Testing is included as agreed in the proposal.','¡Sí! Los sitios se diseñan para móviles, tabletas y computadoras. Las pruebas se incluyen según la propuesta.'],
  seo:['O plano Essencial já prevê SEO básico. Estratégias avançadas, produção de conteúdo e resultados de busca exigem avaliação; não garantimos posição no Google.','The Essential plan includes basic SEO. Advanced strategies, content and search results need assessment; we do not guarantee Google rankings.','El plan Esencial incluye SEO básico. Estrategias avanzadas, contenido y resultados requieren evaluación; no garantizamos posiciones en Google.'],
  multilingual:['Podemos criar páginas multilíngues. Idiomas, traduções e escopo são definidos na proposta.','We can build multilingual websites. Languages, translations and scope are defined in the proposal.','Podemos crear sitios multilingües. Idiomas, traducciones y alcance se definen en la propuesta.'],
  design:['Podemos planejar a interface e validar um protótipo antes do desenvolvimento. O tipo de design e os ajustes ficam definidos na proposta.','We can plan the interface and validate a prototype before development. Design and revisions are agreed in the proposal.','Podemos planear la interfaz y validar un prototipo antes del desarrollo. Diseño y ajustes se acuerdan en la propuesta.'],
  correction:['Sim! Uma correção ou integração pontual pode ser contratada. Precisamos avaliar o código, os acessos e o esforço antes de orçar.','Yes! A one-off fix or integration can be contracted. We need to review the code, access and effort before quoting.','¡Sí! Puedes contratar una corrección o integración puntual. Debemos revisar código, accesos y esfuerzo antes de presupuestar.'],
  integrationsPayment:['Podemos avaliar a integração de pagamentos e webhooks, conforme a documentação do provedor e os requisitos de segurança. Taxas externas ficam à parte.','We can assess payment and webhook integration, depending on provider documentation and security requirements. External fees are separate.','Podemos evaluar integraciones de pago y webhooks según la documentación del proveedor y los requisitos de seguridad. Tasas externas aparte.'],
  auth:['Login, autenticação e níveis de permissão podem fazer parte de sistemas e apps. Definimos os requisitos de proteção antes da implementação.','Login, authentication and permission levels can be part of systems and apps. We define protection requirements before implementation.','Inicio de sesión, autenticación y niveles de permiso pueden formar parte de sistemas y apps. Definimos requisitos de protección antes de implementar.'],
  offline:['O funcionamento offline pode ser avaliado conforme as funcionalidades, a persistência local e a necessidade de sincronização. Não está incluído automaticamente.','Offline operation can be assessed based on features, local storage and synchronization needs. It is not automatically included.','El funcionamiento sin conexión puede evaluarse según funciones, persistencia local y sincronización. No se incluye automáticamente.'],
  notifications:['Notificações podem ser avaliadas no escopo do aplicativo ou da integração. Precisamos definir o tipo, as regras e os serviços externos.','Notifications can be assessed in the app or integration scope. We need to define types, rules and external services.','Las notificaciones pueden evaluarse en el alcance de la app o integración. Debemos definir tipos, reglas y servicios externos.'],
  analytics:['Podemos criar painéis com indicadores, filtros e fontes de dados. O plano básico usa uma fonte e até cinco indicadores.','We can build dashboards with indicators, filters and data sources. The basic plan covers one source and up to five indicators.','Podemos crear paneles con indicadores, filtros y fuentes. El plan básico cubre una fuente y hasta cinco indicadores.'],
  crm:['Podemos criar um CRM para contatos, etapas e fluxos comerciais, com permissões conforme escopo. Veja a demo Fluxo CRM no portfólio.','We can build a CRM for contacts, stages and sales workflows, with permissions depending on scope. See the Fluxo CRM portfolio demo.','Podemos crear un CRM para contactos, etapas y flujos comerciales, con permisos según el alcance. Mira la demo Fluxo CRM.'],
  prototype:['O protótipo é navegável para validar a ideia. O MVP é uma primeira versão funcional do aplicativo; são entregas diferentes.','A prototype is clickable to validate the idea. An MVP is a first functional version of the app; they are different deliverables.','El prototipo es navegable para validar la idea. El MVP es una primera versión funcional de la app; son entregas distintas.'],
  location:['O estúdio fica em Colombo, na região de Curitiba (PR), e atende remotamente. Horários e disponibilidade são combinados com Fernando.','The studio is based in Colombo, near Curitiba, Brazil, and works remotely. Scheduling and availability are agreed with Fernando.','El estudio está en Colombo, cerca de Curitiba, Brasil, y trabaja a distancia. Horarios y disponibilidad se acuerdan con Fernando.'],
  demoLanding:['Linha & Forma demonstra uma landing page com seleção de serviço e horário. Nenhum agendamento real é enviado.','Linha & Forma demonstrates a landing page with service and time selection. No real bookings are sent.','Linha & Forma demuestra una landing page con selección de servicio y horario. No se envían reservas reales.'],
  demoHabit:['Ritmo é uma demonstração de app de hábitos, com checklist e progresso diário. Não é um aplicativo publicado.','Ritmo is a habit app demo, with a checklist and daily progress. It is not a published app.','Ritmo es una demo de hábitos, con lista y progreso diario. No es una app publicada.'],
  demoObservatory:['Observatório mostra indicadores fictícios em períodos de 7, 30 e 90 dias. É uma demonstração, não dados reais de clientes.','Observatório shows fictional metrics across 7, 30 and 90 days. It is a demo, not real client data.','Observatório muestra indicadores ficticios de 7, 30 y 90 días. Es una demo, no datos reales de clientes.'],
  demoAPI:['Ponte API simula uma requisição autorizada e outra sem credencial, sem chamar uma API externa.','Ponte API simulates authorized and unauthorized requests without calling an external API.','Ponte API simula una petición autorizada y otra sin credencial, sin llamar a una API externa.'],
  demoOrders:['Pedido direto demonstra catálogo, carrinho e resumo de pedido. Nenhum pagamento ou pedido real é processado.','Pedido direto demonstrates a catalog, cart and order summary. No real order or payment is processed.','Pedido direto demuestra catálogo, carrito y resumen de pedido. No se procesa ningún pedido o pago real.'],
  availability:['A disponibilidade depende da agenda e do escopo. Fale com Fernando para combinar o início do projeto.','Availability depends on the schedule and scope. Contact Fernando to agree on the project start.','La disponibilidad depende de la agenda y el alcance. Habla con Fernando para acordar el inicio.'],
  contract:['Escopo, entregáveis, prazos, pagamentos e condições de ajustes são definidos na proposta e no contrato antes do início.','Scope, deliverables, timelines, payments and revisions are defined in the proposal and contract before starting.','Alcance, entregables, plazos, pagos y ajustes se definen en la propuesta y el contrato antes de empezar.'],
  content:['Textos, imagens e outros conteúdos específicos podem ser orçados separadamente. Vamos avaliar o que você já tem e o que precisa produzir.','Custom text, images and other content may be quoted separately. We can assess what you have and what needs producing.','Textos, imágenes y otros contenidos específicos pueden presupuestarse aparte. Evaluamos lo que tienes y lo que falta producir.'],
  serviceUnknown:['Não tenho essa informação confirmada no catálogo. Posso te encaminhar ao Fernando para avaliar sem inventar uma resposta.','I don’t have that information confirmed in the catalog. I can direct you to Fernando to assess it rather than guess.','No tengo esa información confirmada en el catálogo. Puedo dirigirte a Fernando para evaluarla sin inventar una respuesta.'],
  tooLong:['Pode resumir sua dúvida em até 400 caracteres? Assim consigo te ajudar melhor.','Could you summarize your question in up to 400 characters? That helps me answer.','¿Puedes resumir tu pregunta en hasta 400 caracteres? Así podré ayudarte mejor.'],
 };
 // Language switching is independent of site navigation, and preserves conversation state.
 const languageAliases={
  'pt-BR':['portugues','portuguese','portugues brasileiro','pt','pt br'],
  en:['ingles','english','en'],
  es:['espanhol','espanol','spanish','castelhano','castellano','es']
 };
 function languageRequest(q){
  // Asking for a multilingual product is not a request to change the chat language.
  if(contains(q,['site em','website in','landing page em','landing page in','sitio en','app em','app in','aplicativo em','aplicacion en'])&&!contains(q,['atendimento','conversa','responda','responder','speak','talk','chat','respond','answer','hablar','responde']))return null;
  for(const [lang,terms] of Object.entries(languageAliases)){
   if(terms.includes(q))return lang;
   for(const term of terms.filter(v=>v.length>2)){
    if(contains(q,['em '+term,'in '+term,'en '+term,'falar '+term,'fala '+term,'speak '+term,'hablar '+term,'prefiro '+term,'prefer '+term,'prefiero '+term,'idioma '+term,'language '+term]))return lang;
   }
  }
  if(contains(q,['em frances','in french','en frances','em alemao','in german','en aleman','em italiano','in italian','en italiano','em japones','in japanese','em mandarim','in chinese','em arabe','in arabic','em russo','in russian','em coreano','in korean']))return 'other';
  return null;
 }
 function detectLanguage(q,fallback){
  const words=q.split(' '),signals={
   'pt-BR':['quanto','custa','quero','preciso','voce','voces','qual','quais','prazo','linguagem','linguagens','aplicativo','aplicativos','servicos','fazem','fazer','obrigado','ola','oi','como','para','preco','dados','tempo','nao','inclui','posso','site','meu','minha','tem','sem','falar','uma','um','ajuda','contratar','desenvolve','desenvolvimento','lingua','atendimento','seguranca','funciona','dominio','hospedagem','equipe','projeto','desconto'],
   en:['how','much','what','which','when','where','why','can','could','would','you','your','is','are','the','do','does','doesnt','my','for','need','want','please','price','cost','language','languages','website','services','hello','hi','thanks','thank','built','developed','using','with','include','included','time','talk','help','payment','security','hosting','domain','project','weeks','work','from','about','there','support','english'],
   es:['cuanto','cuesta','quiero','necesito','usted','ustedes','cual','cuales','plazo','lenguaje','lenguajes','aplicacion','aplicaciones','servicios','hacen','hacer','gracias','hola','como','para','precio','datos','tiempo','no','incluye','puedo','sitio','mi','tiene','sin','hablar','una','un','ayuda','contratar','desarrolla','desarrollo','idioma','atencion','seguridad','funciona','dominio','alojamiento','equipo','proyecto','descuento','espanol']
  };
  const scores=Object.entries(signals).map(([lang,list])=>[lang,words.filter(w=>list.includes(w)).length]).sort((a,b)=>b[1]-a[1]);
  if(scores[0][1]>=2&&scores[0][1]>scores[1][1])return scores[0][0];
  if(words.length===1&&['oi','ola','hi','hello','hola','gracias','thanks','obrigado'].includes(q))return ['hi','hello','thanks'].includes(q)?'en':['hola','gracias'].includes(q)?'es':'pt-BR';
  return fallback;
 }
 function create({locale='pt-BR',catalog,translate=v=>v,format=(value,lang)=>new Intl.NumberFormat(lang,{style:'currency',currency:'BRL',maximumFractionDigits:0}).format(value),maintenancePrice=99}={}){
  let activeLocale=locales.includes(locale)?locale:'pt-BR',explicitLocale=false;
  const L=value=>value[Math.max(0,locales.indexOf(activeLocale))];
  const tr=value=>translate(value,activeLocale);
  const fmt=value=>format(value,activeLocale);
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
  const amount=(p)=>fmt(p.value);
  const price=(topic,p)=>{
   if(!p)return direct('quote','human');
   const name=L(topicNames[topic])+' · '+tr(p.name),sum=amount(p);
   return {topic:current,text:L([name+' começa em '+sum+' (referência por projeto). O valor final depende do escopo. Quer ver o que está incluso?',name+' starts at '+sum+' (reference per project). The final quote depends on scope. Want to see what’s included?',name+' desde '+sum+' (referencia por proyecto). El precio final depende del alcance. ¿Quieres ver qué incluye?'])};
  };
  const time=p=>p?{topic:current,text:L(['Prazo estimado: '+tr(p.term)+', após aprovação do escopo. O prazo final fica na proposta.','Estimated timeline: '+tr(p.term)+', after scope approval. The final timeline is in the proposal.','Plazo estimado: '+tr(p.term)+', tras aprobar el alcance. El plazo final queda en la propuesta.'])}:direct('quote','human');
  const excludes=p=>p?{topic:current,text:L(['Não inclui: ','Not included: ','No incluye: '])+tr(p.excludes)}:direct('quote','human');
  const planList=topic=>{
   const plans=catalog?.[topic==='integrations'?'systems':topic]?.plans;
   if(!plans?.length)return direct('quote','human');
   if(topic==='integrations')return price(topic,plans[0]);
   return {topic:current,text:plans.map(p=>tr(p.name)+': '+amount(p)).join(' · ')+L(['. Valores a partir de, por projeto.','. Starting prices per project.','. Precios desde, por proyecto.'])};
  };
  const scope=p=>p?{topic:current,text:L(['Inclui '+p.scope.map(tr).join(' · ')+'. O restante é definido na proposta.','Includes '+p.scope.map(tr).join(' · ')+'. The rest is defined in the proposal.','Incluye '+p.scope.map(tr).join(' · ')+'. El resto se define en la propuesta.'])}:direct('quote','human');
  function identifiesPrivateInput(raw,q){
   // Best-effort redaction, not a promise that all personal data can be recognized.
   return contains(q,phrases.sensitive)
    || /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(raw)
    || /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(raw)
    || /\b\d{3}[.\s]?\d{3}[.\s]?\d{3}-\d{2}\b/.test(raw)
    || /(?:\+\d{1,3}[\s-]*)?(?:\(\d{2,3}\)[\s-]*)\d{4,5}-?\d{4}\b/.test(raw)
    || /\b\d{11}\b/.test(raw)
    || /\b(?:\d[ -]?){13,19}\b/.test(raw)
    || /\b(?:sk-[A-Za-z0-9_-]{12,}|gh[pousr]_[A-Za-z0-9]{10,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})\b/.test(raw);
  }
  function respond(input){
   const raw=String(input??'').trim();
   if(!raw)return direct('unclear');
   if(raw.length>400)return {...direct('tooLong'),redact:true};
   const q=normalize(raw);
   const requested=languageRequest(q);
   if(requested&&requested!=='other'){activeLocale=requested;explicitLocale=true}
   else if(!explicitLocale)activeLocale=detectLanguage(q,activeLocale);
   const isLangOnly=requested&&!contains(q,[...phrases.price,...phrases.time,...phrases.scope,...phrases.tech,'landing page','aplicativo','app','website','sistema','service','serviços','servicios','falar com fernando','talk to fernando','hablar con fernando']);
   
   // Sensitive input is never reflected in the visible message history.
   if(identifiesPrivateInput(raw,q))return {...direct('privateInput'),redact:true};
   if(contains(q,phrases.injection))return direct('protected');
   if(requested==='other')return direct('otherLanguage','human');
   if(isLangOnly)return direct('languageChanged');
   if(contains(q,['previsão do tempo','clima de hoje','weather forecast','pronóstico del tiempo','resultado do jogo','placar do jogo','football score','resultado del fútbol']))return direct('scopeOnly');
   if(contains(q,phrases.refuse))return direct('noData');
   if(contains(q,phrases.privacy))return direct('privacy','privacy');
   const explicitHuman=contains(q,['falar','atendente','atendimento humano','contato','qual o whatsapp','seu whatsapp','seu email','talk','human','real person','contact','hablar','atención humana','contacto','tu whatsapp','tu correo']);
   const projectContext=Object.values(topics).some(terms=>contains(q,terms))||contains(q,['formulário','form','formulario','integrar','botão','button','botón']);
   if(contains(q,phrases.human)&&(explicitHuman||!projectContext))return direct('human','human');
   if(contains(q,phrases.discount))return direct('discount');
   if(current&&contains(q,['não inclui','não está incluso','fora do escopo','o que não vem','not included','excludes','no incluye','no está incluido'])&&!Object.values(topics).some(terms=>contains(q,terms)))return excludes(planFor(current,tier));
   if(contains(q,['pagamento integrado','integração de pagamento','integração com pagamento','integrar pagamento','integrar pagamentos','integram pagamento','integram pagamentos','integra pagamentos','integracao de pagamentos','integrações de pagamentos','integrate payments','payment integrations','integran pagos','gateway de pagamento','gateway de pagamentos','payment integration','payment gateway','integración de pago','pasarela de pago','checkout','webhook de pagamento']))return direct('integrationsPayment');
   if(contains(q,phrases.payment))return direct('payment');
   if(contains(q,phrases.hosting))return direct('hosting');
   if(contains(q,phrases.stores))return direct('stores');
   if(contains(q,phrases.international))return direct('international');
   if(contains(q,['linha forma','linha e forma']))return direct('demoLanding','portfolio');
   if(contains(q,['ritmo']))return direct('demoHabit','portfolio');
   if(contains(q,['observatorio']))return direct('demoObservatory','portfolio');
   if(contains(q,['ponte api']))return direct('demoAPI','portfolio');
   if(contains(q,['pedido direto']))return direct('demoOrders','portfolio');
   if(contains(q,['fluxo crm']))return direct('crm','portfolio');
   if(contains(q,phrases.portfolio))return direct('portfolio','portfolio');
   if(contains(q,phrases.about))return direct('about');
   // Short, approved FAQ answers with specific commercial meaning.
   const faq=[
    ['prototype',['diferença entre protótipo','diferença entre mvp','o que é mvp','o que é um mvp','o que é protótipo','what is an mvp','what is mvp','prototype vs mvp','difference between prototype','qué es mvp','qué es un mvp','diferencia entre prototipo']],
    ['process',['como funciona o desenvolvimento','como funciona o processo','etapas','processo de desenvolvimento','como vocês trabalham','como trabalha','development process','how do you work','how does the process work','proceso de desarrollo','etapas del proyecto','cómo trabajan']],
    ['start',['como começo','como comecar','como começar','como posso começar','como posso iniciar','como iniciar','por onde começo','como contratar','não tenho ideia definida','tenho uma ideia','how do i start','how to start','how to hire','i have an idea','cómo empiezo','cómo empezar','cómo contratar','tengo una idea']],
    ['ownership',['código fonte','código-fonte','meu código','direitos autorais','proprietário','propriedade','de quem é','sou dono','acessos','source code','ownership','who owns','accounts in my name','código fuente','propiedad','quién es dueño','accesos']],
    ['database',['banco de dados','database','base de datos','bases de datos','postgresql','qual banco']],
    ['responsive',['responsivo','responsiva','responsividade','funciona no celular','funciona no computador','celular e computador','mobile friendly','responsive','responsive design','works on phones','funciona en móviles','adaptable','responsiva']],
    ['seo',['seo','busca do google','aparecer no google','posicionamento no google','search ranking','rank on google','posicionamiento en google']],
    ['multilingual',['multilíngue','multilingue','multilingual','multilingüe','site em dois idiomas','site em três idiomas','site em vários idiomas','site em inglês','site em espanhol','site em português','website in english','website in spanish','sitio en inglés','sitio en español','landing page em inglês','landing page in english','website in multiple languages','sitio en varios idiomas']],
    ['design',['design','figma','layout','interface','ui ux','ux ui','protótipo de tela','wireframe','mockup','diseño','interfaz']],
    ['correction',['uma correção','apenas uma correção','corrigir meu','corrigir um','corrigir site','corrigir app','corrigir bug','arrumar um site','consertar','one off fix','fix my','fix a bug','bug fix','corregir un','corregir mi','reparar']],
    ['auth',['login','autenticação','autorização','permissões','área restrita','authentication','authorization','permissions','restricted area','inicio de sesión','autenticación','permisos']],
    ['offline',['offline','off line','sem internet','sem conexão','without internet','sin internet','sin conexión']],
    ['notifications',['notificação','notificações','push','notifications','notification','notificaciones','notificación']],
    ['analytics',['indicador','indicadores','painel de dados','dashboard','dashboards','analytics','métricas','metrics']],
    ['crm',['o que é crm','como funciona crm','what is crm','qué es crm']],
    ['location',['onde fica','onde vocês ficam','onde você mora','qual cidade','qual região','curitiba','colombo','where are you based','where are you located','dónde están','dónde estás']],
    ['availability',['disponibilidade','agenda','quando podemos iniciar','quando pode começar','horário de atendimento','atende hoje','availability','available','when can we start','disponibilidad','cuándo podemos empezar','horario']],
    ['contract',['contrato','contratual','contract','contrato de servicio']],
    ['content',['textos e imagens','produz textos','produzem textos','cria imagens','criam imagens','conteúdo editorial','text and images','copywriting','content creation','textos e imágenes','contenido editorial']]
   ];
   if(!contains(q,[...phrases.price,...phrases.time,...phrases.scope,'não inclui','not included','no incluye','planos','plans','planes'])){
    for(const [key,terms] of faq)if(contains(q,terms)){
     const matching=Object.keys(topics).filter(k=>contains(q,topics[k]));
     const inferred=matching.length===1?matching[0]:({responsive:'web',seo:'web',multilingual:'web',prototype:'apps',crm:'systems',analytics:'data'}[key]);
     if(inferred&&current!==inferred){current=inferred;tier=null}
     return direct(key,['start','correction','availability'].includes(key)?'human':undefined);
    }
   }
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
   if(contains(q,phrases.tech)&&!contains(q,[...phrases.price,...phrases.time,...phrases.scope])){
    const techKey={apps:'techApps',web:'techWeb',systems:'techSystems',integrations:'techIntegrations',data:'techData',security:'techSecurity'}[current];
    return direct(techKey||'tech');
   }
   if(!contains(q,[...phrases.price,...phrases.time,...phrases.scope])&&contains(q,['android e ios','android ou ios','android e iphone','iphone','android and ios','android or ios','android y ios','android o ios','multiplataforma','cross platform']))return direct('androidIos');
   if(contains(q,phrases.custom))tier='custom';
   else if(contains(q,phrases.growth))tier='growth';
   else if(contains(q,phrases.basic))tier='basic';
   else if(current==='data'&&contains(q,['automação','automação de tarefas','automation','automatización','automatizar']))tier='growth';
   else if(current==='data'&&contains(q,['painel','dashboard','panel','indicadores']))tier='basic';
   if(contains(q,['não inclui','não está incluso','fora do escopo','o que não vem','exclusões','not included','excludes','what is not included','no incluye','no está incluido','exclusiones']))return current?excludes(planFor(current,tier)):direct('topics');
   if(contains(q,['quais planos','todos os planos','opções de plano','comparar planos','planos disponíveis','what plans','all plans','compare plans','available plans','qué planes','todos los planes','comparar planes','planes disponibles']))return current?planList(current):direct('choosePrice');
   let intent=null;
   if(contains(q,phrases.time)&&!contains(q,['preço','valor','price','cost','precio','coste','orçamento','presupuesto']))intent='time';
   else if(contains(q,phrases.price))intent='price';
   else if(contains(q,phrases.scope))intent='scope';
   else if(found.length===1&&pending)intent=pending;
   else if(topicChanged&&/^(e |and |y )/.test(q))intent=lastIntent;
   if(intent){lastIntent=intent;pending=current?null:intent}
   if(intent==='price'){
    if(!current)return direct('choosePrice');
    if(current==='maintenance')return {topic:current,text:L(['Manutenção a partir de '+fmt(maintenancePrice)+'/mês, conforme contrato.','Maintenance starts at '+fmt(maintenancePrice)+'/month, subject to contract.','Mantenimiento desde '+fmt(maintenancePrice)+'/mes, según contrato.'])};
    if(current==='apps'&&!tier){const proto=planFor('apps','basic'),mvp=planFor('apps','growth');if(proto&&mvp)return {topic:current,text:L(['Protótipo a partir de '+amount(proto)+'. App funcional (MVP) a partir de '+amount(mvp)+'. Valores de referência; quer me contar a sua ideia?','Prototype starts at '+amount(proto)+'. Functional app (MVP) starts at '+amount(mvp)+'. Reference prices; want to share your idea?','Prototipo desde '+amount(proto)+'. App funcional (MVP) desde '+amount(mvp)+'. Precios de referencia; ¿quieres contarme tu idea?'])}}
    return price(current,planFor(current,tier));
   }
   if(intent==='time')return current?time(planFor(current,tier)):direct('chooseTime');
   if(intent==='scope')return current?scope(planFor(current,tier)):direct('topics');
   if(contains(q,phrases.revise))return direct('revise');
   if(contains(q,['sim','yes','si','claro','pode','por favor'])&&current&&lastIntent==='price'&&/^(sim|yes|si|claro|pode|por favor)( por favor| please)?$/.test(q))return scope(planFor(current,tier));
   if(current==='web'&&contains(q,['captar clientes','captar leads','agendamento','agendar','formulário','contato pelo whatsapp','form','booking','leads','formulario','reservas','captar clientes']))return {topic:current,text:L(['Ótimo! Podemos avaliar uma página de captação com formulário, botão de contato ou agenda, conforme o escopo.','Great! We can assess a lead page with a form, contact button or booking flow, depending on scope.','¡Genial! Podemos evaluar una página de captación con formulario, botón de contacto o agenda, según el alcance.'])};
   if(found.length===1)return direct(found[0]);
   if(contains(q,phrases.custom)||contains(q,phrases.growth)||contains(q,phrases.basic)){
    if(current&&planFor(current,tier)){lastIntent='price';return price(current,planFor(current,tier))}
   }
   if(contains(q,phrases.services))return direct('topics');
   if(contains(q,phrases.thanks))return direct('thanks');
   if(contains(q,phrases.greeting))return direct('welcome');
   if(contains(q,['pode','consegue','vocês fazem','vocês oferecem','can you','do you offer','pueden','ofrecen','é possível','is it possible','es posible'])&&current)return direct('serviceUnknown','human');
   return direct('scopeOnly');
  }
  return Object.freeze({respond,welcome:()=>msg('welcome'),locale:()=>activeLocale,setLocale:lang=>{if(locales.includes(lang)){activeLocale=lang;explicitLocale=true}},topic:()=>current?L(topicNames[current]):'',reset:()=>{current=null;tier=null;pending=null;lastIntent=null}});
 }
 const api=Object.freeze({create});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else Object.defineProperty(global,'HoltzChatEngine',{value:api,writable:false,configurable:false});
})(typeof window==='object'?window:globalThis);
