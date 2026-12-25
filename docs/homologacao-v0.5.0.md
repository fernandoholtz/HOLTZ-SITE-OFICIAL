# Holtz. — Homologação v0.5.0 (25/12/2026)

**Fase:** pré-lançamento; o site permanece no GitHub Pages, público para testes, com noindex. A decisão de lançar continua com Fernando.

## 1. Segurança e proteção de dados

### Implementado
- CSP em meta: somente scripts, fontes, imagens e conexões da própria origem (imagens também data/blob); sem execução de script inline ou eval, objetos, frames, workers ou formulários que enviem diretamente; estilos inline continuam necessários aos cálculos de layout. CSP em meta não substitui cabeçalhos HTTP de hospedagem: frame-ancestors, HSTS, Permissions-Policy e X-Content-Type-Options devem ser avaliados no hospedeiro final; não alegamos que a meta os configura.
- Referrer-Policy via meta no-referrer; links externos com proteção de opener. Fontes locais OFL (Fraunces, Inter Tight, JetBrains Mono), sem Google Fonts remoto. Nenhum rastreador ou API de IA instalado no código.
- Minimização: briefing local com nome/e-mail opcionais, campos com limites, dados e links temporários removidos ao fechar ou invalidar o resumo. O assistente trata mensagens como texto, não HTML, com redação por heurística de padrões reconhecidos (não é detector universal). Encaminhamento é voluntário e não envia o histórico automaticamente.
- Preferência holtz.locale escrita apenas quando o visitante escolhe idioma. O aviso apresenta controle que limpa conversa, formulário e preferência; não apaga arquivos baixados, área de transferência, dados já recebidos por serviços externos ou cookies fora do controle do site.
- Aviso em PT-BR/EN/ES com dados tratados, finalidade, armazenamento local, serviços externos, direitos e canal de privacidade; página independente privacidade.html funciona sem JavaScript. A ausência de trackers no código não é garantia de inexistência de registros técnicos no GitHub ou em outros serviços.
- Testes automatizados security.cjs verificam isolamento de rede, CSP, dados não persistidos, markup de entrada como texto, redação e limpeza. O código e o catálogo comercial são públicos; não há servidor de autenticação, coleta, pagamentos ou chaves de IA.

### Procedimento operacional a validar com Fernando antes de lançamento
- Controlador responsável pelo atendimento: Fernando Holtz Ventura. Canal atual: e-mail informado no site, a substituir quando houver domínio/e-mail profissional verificado. Confirmar identidade do solicitante proporcionalmente, sem solicitar dados excessivos.
- Registrar finalidade e base legal para cada categoria de contato. Para orçamento solicitado pelo titular, avaliar art. 7º, V da LGPD; obrigações legais e demais bases conforme a finalidade. Não usar consentimento genérico para toda finalidade.
- Proposta de rotina (não é política de retenção automaticamente aplicada): revisar contatos de orçamento sem continuidade depois de 90 dias e eliminar o que não for necessário; retenção contratual/fiscal e defesa de direitos conforme obrigações e orientação jurídica. Definir responsáveis e periodicidade antes de afirmar prazo exato.
- Manter canal de direitos, registro mínimo de pedidos, confirmação de recebimento, resposta no prazo legal aplicável e exclusão nos canais sob controle, sem prometer deletar mensagens do destinatário ou registros de terceiros.
- Avaliar termos e privacidade do GitHub Pages, WhatsApp, provedor de e-mail, LinkedIn, eventuais transferências internacionais e adequação ao público internacional. Não presumir conformidade com GDPR ou outras leis.
- MFA no GitHub e e-mail, mínimo privilégio, backups e procedimento de incidente: identificar, bloquear exposição, preservar evidências, avaliar risco aos titulares, avaliar obrigações de comunicação à ANPD e aos afetados conforme normas vigentes. Não publicar dados de leads, segredos ou registros de produção no GitHub.
- A revisão é técnica e documental; não constitui parecer jurídico, certificação LGPD ou teste de invasão completo.

Referências oficiais:
- [LGPD — Lei 13.709/2018, arts. 6, 7, 9, 18 e 46](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm)
- [ANPD — Resolução CD/ANPD 2/2022](https://www.gov.br/anpd/pt-br/acesso-a-informacao/institucional/atos-normativos/regulamentacoes_anpd/resolucao-cd-anpd-no-2-de-27-de-janeiro-de-2022)
- [ANPD — Guia de segurança para agentes de tratamento de pequeno porte](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/processo-guia-orientativo-sobre-seguranca-da-informacao-para-agentes-de-tratamento-de-pequeno-porte.pdf)
- [GitHub — Política de privacidade](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement)

## 2. Acessibilidade, conteúdo e performance

- Foco de teclado com contraste, navegação de salto ao conteúdo, controles roláveis e alvos de toque; respeito à preferência de movimento reduzido.
- Em dispositivos touch e conexões com economia de dados/2G, iniciar no modo Calmo. O visitante ainda pode selecionar Movimento ativo, preservando a experiência orbital. Nenhum planeta foi removido.
- Fontes locais em WOFF2, subconjunto latino/latino estendido, licenças incluídas; 4 arquivos totalizam aproximadamente 259 KiB. Sem upload de credenciais, leads ou integração de IA.
- Revisão das strings visíveis em português, inglês e espanhol a partir do catálogo; marcas e nomes próprios das demonstrações preservados. Seis demos seguem identificadas como conceitos/simulações, sem métricas de clientes ou pagamentos reais. As traduções ainda precisam de leitura humana final (especialmente expressões comerciais).
- Testes acrescentados: axe WCAG 2.x A/AA (não substitui auditoria humana ou certificação WCAG), rede móvel simulada em Chromium (150 ms, 200 kB/s, CPU 4×; FCP, LCP, CLS e tamanho de recursos), WebKit/iPhone simulado e Firefox em viewport móvel. Resultados em GitHub Actions. São simulações, não medição em aparelho físico ou dados de usuários reais.
- O catálogo de 12 planos, valores, prazos e respostas comerciais permanece sem alterações de preço; consultar [relatório de 124 Q&As](homologacao-v0.4.0.md). A aprovação comercial não pode ser inferida de um pedido de atualização técnica.

### Resultados verificados em 25/12/2026
A execução [51864057236 — Homologação técnica](https://github.com/fernandoholtz/HOLTZ-SITE-OFICIAL/actions/runs/51864057236) terminou com **sucesso**. As 164 verificações do assistente, 9 geometrias de teclado e transições e seis tamanhos móveis passaram. Chromium, WebKit / iPhone 15 emulado e Firefox aprovaram os fluxos de navegação, chat, privacidade e briefing. O teste de segurança aprovou CSP, ausência de chamadas externas, armazenamento, redação de padrões, entradas HTML como texto e limpeza local.

Axe auditou página, chat, privacidade e briefing nos três idiomas (12 auditorias): **0 violações automatizadas**, com 2 verificações por auditoria marcadas para análise manual. Não é uma declaração de conformidade WCAG completa.

| Métrica de uma execução móvel simulada (rede 200 kB/s, latência 150 ms, CPU 4×) | Resultado |
|---|---:|
| First Contentful Paint | 2,396 s |
| Largest Contentful Paint observado | 2,396 s |
| Cumulative Layout Shift observado | 0,00034 |
| Transferência inicial de recursos (sem HTML) | 643.619 bytes |
| Chamadas de recursos externos | 0 |
| Fontes WOFF2 carregadas | 4/4 |

O desempenho é uma medição de laboratório de uma execução, não uma promessa de velocidade, teste físico ou dados de campo. A página publicada 0.5.0 foi também aberta manualmente no navegador remoto, e o botão de limpeza retornou confirmação de dados locais apagados.

## 3. Roteiro físico (Fernando ou testador autorizado)

Em cada navegador: S25 Ultra Samsung Internet + Chrome; Android menor Chrome; iPhone Safari. Registrar aparelho, versão do SO, navegador, rede, idioma, resultado e print/vídeo quando falhar. Repetir em vertical/horizontal e conexão móvel.

| Teste | Critério de aceite |
|---|---|
| Carregamento e rolagem | oito seções navegáveis, sem tela em branco, travamento ou rolagem horizontal |
| Menu | abre/fecha por toque, rolagem de menu em paisagem, link leva à seção correta |
| Chat e teclado | abrir, digitar, enviar 3 perguntas, esconder teclado, girar; campo e envio permanecem acima do teclado |
| Contexto e idiomas | perguntar linguagem do app, preço, prazo; mudar PT/EN/ES mantendo assunto |
| Briefing | gerar sem nome/e-mail, preencher texto longo, fechar e reabrir sem dados anteriores |
| Privacidade | abrir aviso, limpar dados locais, verificar chat e formulário; link independente |
| Portfólio | 6 demonstrações abrem, funcionam e fecham; nenhuma ação efetiva |
| Foco e leitura | TalkBack/VoiceOver, aumentar fonte, zoom, contraste, navegação por teclado quando possível |
| Desempenho | testar 4G/rede fraca, modo Calmo e Movimento ativo, medir aquecimento/travamento percebido |
| Contato | verificar links WhatsApp, e-mail e LinkedIn antes de enviar; envio de teste só pelo responsável |

## 4. Domínio e e-mail profissional — resolução condicionada à titularidade
O endereço de homologação continua https://fernandoholtz.github.io/HOLTZ-SITE-OFICIAL/. Não criar CNAME apontando para domínio não comprado/verificado, não supor e-mail existente, não comprar serviço sem autorização.

1. Fernando informa domínio já registrado ou escolhe e registra domínio. Verificar disponibilidade e titularidade; escolher provedor de e-mail e endereço profissional (ex.: contato@domínio).
2. Verificar domínio no perfil GitHub (Settings → Pages → Add a domain) usando registro TXT exibido pelo GitHub e publicado no DNS do titular.
3. Configurar DNS conforme instruções GitHub Pages e o domínio escolhido (CNAME para subdomínio ou A/AAAA/ALIAS no domínio raiz). Evitar wildcard DNS. Configurar domínio no repositório, confirmar DNS e habilitar HTTPS.
4. No provedor de e-mail, configurar MX, SPF (um registro válido), DKIM e DMARC em conformidade com suas instruções, sem copiar registros de provedores não escolhidos. Verificar envio/recebimento e autenticação.
5. Atualizar site inteiro (contatos, canal LGPD, política independente, chat, links e metadados), testar de novo. Não alterar MX ou DNS existente sem autorização e sem verificar impacto.
6. O GitHub Pages não permite hospedar gratuitamente sites destinados principalmente a operar negócios online ou facilitar transações comerciais. Portanto, manter GitHub Pages como homologação e escolher hospedagem que permita o uso comercial pretendido antes de divulgar o site, com cabeçalhos HTTP configuráveis. O domínio final deve apontar à hospedagem escolhida, não necessariamente ao GitHub. Não ativar indexação sem aprovação.

Fontes: [Verificar domínio no GitHub Pages](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages), [HTTPS do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https), [Termos para produtos adicionais do GitHub](https://docs.github.com/pt/site-policy/github-terms/github-terms-for-additional-products-and-features).

## 5. Critérios finais de aceite

- [ ] Fernando dá retorno dos testes em aparelhos físicos.
- [ ] Aprovação explícita de valores, prazos, escopo e 124 exemplos de respostas comerciais (relatório anterior).
- [ ] Aprovação de procedimento LGPD e segurança operacional, incluindo retenção, direitos, incidentes e serviços externos.
- [ ] Domínio e e-mail profissional registrados, verificados e configurados.
- [ ] Revisão humana final dos três idiomas e direitos/credenciais do portfólio.
- [ ] Autorizar lançamento comercial, indexação e nova configuração de hospedagem se necessária.

