# holtz. — Estúdio digital independente

Site comercial de Fernando Holtz Ventura. Versão de homologação v0.5.1, baseada no protótipo aprovado em 25/12/2026.

## Executar localmente

O site é estático, sem compilação, servidor de aplicação ou banco de dados. Na raiz do repositório:

```sh
python3 -m http.server 8000
```

Acesse http://localhost:8000. Utilize HTTP local em vez de abrir o HTML via `file://`: as texturas são recursos separados.

## Estrutura

- `index.html`: seções, navegação, conteúdo comercial e diálogos.
- `assets/css/site.css`: estilos responsivos, identidade, planetas e animações.
- `assets/css/no-script.css`: navegação legível sem JavaScript.
- `assets/js/i18n.js`: catálogo local PT-BR, EN e ES; seletor e links compartilháveis com `?lang=en` ou `?lang=es`.
- `assets/js/site.js`: navegação, filtros, preços de referência, meteoros, demos, briefing e contatos.
- `assets/js/chat-engine.js`: motor local de classificação de intenções, com respostas comerciais aprovadas e preços do catálogo do site.
- `assets/js/chat.js` e `assets/css/chat.css`: atendimento lateral, idioma do chat independente do site (PT/EN/ES) e contato humano voluntário.
- `assets/js/chat-viewport.js`: acompanha a área visível (VisualViewport) durante a digitação móvel e mantém o campo de envio acessível.
- `assets/js/planets.js`: projeção esférica interativa, WebGL e alternativa Canvas 2D.
- `assets/planets/`: texturas locais, carregadas conforme a visibilidade dos planetas.
- `assets/fonts/`: fontes locais WOFF2 com licenças OFL, subconjuntos latino/latino estendido.
- `privacidade.html`: aviso de privacidade acessível sem JavaScript, PT/EN/ES.
- `assets/images/`: retrato, campo estelar e favicon aprovados.
- `tests/check.py`: verificação de integridade dos recursos, navegação e seções.
- `tests/chat.cjs`: testes unitários de perguntas, contexto, privacidade e tentativas de manipulação.
- `tests/chat-knowledge.cjs`: cobertura das respostas comerciais, 12 planos e idiomas; use `--report` para obter as perguntas e respostas efetivamente geradas.
- `docs/homologacao-v0.4.0.md`: relatório de perguntas, respostas e checklist pré-lançamento.
- `tests/chat-viewport.cjs`: testes de dimensões, rotação, teclado virtual e fallback.
- `tests/chat-smoke.cjs`: testes de interface do assistente, incluindo simulação de teclado.
- `tests/i18n.cjs`: testes unitários do seletor, mensagens e fallback de idioma.
- `tests/smoke.cjs`: roteiro automatizado de testes de navegador.

## Homologação no GitHub Pages

No GitHub, abra **Settings → Pages**, selecione **Deploy from a branch**, branch `main` e pasta `/ (root)`, então salve. URL prevista: https://fernandoholtz.github.io/HOLTZ-SITE-OFICIAL/

Os arquivos CSS e JavaScript usam uma versão no URL para evitar misturar recursos de releases diferentes. Ao alterar esses arquivos, atualize a versão no HTML. O Pages publica novos commits após o processamento do deploy; não é um servidor de *hot reload*. Aguarde a conclusão em **Actions**. Nesta fase, a página tem uma diretiva `noindex, nofollow`, que não impede o acesso direto nem garante sigilo.

## Validação

```sh
python3 tests/check.py
node --check assets/js/i18n.js
node tests/i18n.cjs
node tests/chat.cjs
node tests/chat-knowledge.cjs
node tests/chat-viewport.cjs
node --check assets/js/site.js
node --check assets/js/planets.js
```

Teste opcional em Chromium (em um clone local, com o servidor em execução):

```sh
npm install --no-save playwright axe-core
npx playwright install chromium webkit firefox
node tests/smoke.cjs
node tests/chat-smoke.cjs
node tests/mobile.cjs
node tests/security.cjs
node tests/accessibility.cjs
node tests/performance.cjs
node tests/cross-browser.cjs
```

Use BASE_URL para testar uma URL diferente. Os dados das demonstrações são ilustrativos; nenhum pedido, reserva, pagamento ou requisição de API real é efetuado. O briefing é produzido no navegador e só sai dele quando o visitante decide compartilhar por e-mail. O chat local não usa IA generativa, não faz chamadas externas, não salva transcrições e não exige dados pessoais. O visitante pode limpar a conversa e escolher compartilhar uma mensagem revisada pelo WhatsApp ou e-mail. Os links de contato existentes no protótipo foram mantidos.

## Homologação v0.5.0

A [revisão técnica e roteiro de homologação](docs/homologacao-v0.5.0.md) reúne controles de segurança, privacidade, acessibilidade, desempenho, seleção de domínio e e-mail e pendências de aprovação. O site continua público para testes com noindex.

## Antes do lançamento comercial

- Revisar preços de referência, escopo, canais de contato e textos legais.
- Validar o comportamento em dispositivos e navegadores reais, incluindo WebGL e Canvas 2D.
- Revisar a localização EN/ES com falantes nativos e validar as mensagens comerciais nos três idiomas.
- Definir domínio, imagem de compartilhamento, indexação e políticas finais de publicação.
- Não incluir credenciais, tokens, segredos, dados privados ou chaves no repositório público. Não há back-end de atendimento, autenticação ou pagamentos nesta versão.

## Créditos e uso

Texturas baseadas nos materiais indicados no rodapé do protótipo: [Solar System Scope](https://ssi.solarsystemscope.com/textures/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) e [NASA/ESA Hubble, OPAL 2015 (mapa de Júpiter)](https://science.nasa.gov/svs/hubble-maps-jupiter-in-4k-ultra-hd/). Texturas adaptadas para projeção e visualização; cores, distâncias e velocidades são ilustrativas. O retrato e a identidade visual pertencem ao projeto. Nenhuma licença geral de redistribuição do código foi concedida.

## Atendimento assistido

O piloto local está ativo. A proposta para uma futura camada generativa, limites e proteção da chave está em [docs/atendimento-ia.md](docs/atendimento-ia.md). Nenhuma chave ou serviço externo de IA foi ativado nesta versão.

## Homologação v0.5.1

O [ajuste de movimento em navegadores móveis](docs/homologacao-v0.5.1.md) documenta a causa, os controles preservados e a homologação pendente nos aparelhos físicos.
