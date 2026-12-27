# Homologação v0.5.1 — movimento móvel

**27/12/2026**

## Causa
A política inicial entrava em modo Calmo quando o navegador informava ponteiro touch ou uma conexão econômica. Esse modo desativava a rotação automática e ocultava os meteoros. Portanto, o acesso pelo navegador interno do Instagram podia apresentar o site estático, mesmo com suporte à renderização.

## Correção
- Movimento ativo em desktop e touch, salvo preferência do sistema por movimento reduzido; o controle manual Calmo/Pausado permanece disponível.
- Conexões com economia de dados ou 2G limitam a cena de fundo a 15 FPS, sem desligá-la; os limites de resolução e cadência dos planetas permanecem.
- A cena e os planetas param quando a página está em segundo plano e retomam quando ela volta à tela, incluindo pagehide/pageshow/focus. A verificação geométrica dos planetas visíveis complementa IntersectionObserver.
- Saltos longos no relógio dos frames não descartam toda a sequência de abertura dos meteoros.
- WebGL e fallback Canvas 2D preservados; mudança de versão dos scripts para reduzir cache desatualizado.
- Sem alteração de layout, conteúdo comercial, chatbot, serviços ou política de privacidade.

## Validação
- Teste de regressão determinístico da política de movimento (`tests/motion-policy.cjs`).
- Teste Playwright para Chromium móvel e WebKit simulado, com identificação semelhante ao Instagram, pixels dos meteoros, rotação real, restauração de página, pausa e preferência de acessibilidade (`tests/motion.cjs`), incluído no workflow de QA.
- Homologação física ainda necessária: Instagram no Galaxy S25 Ultra e outro Android; Instagram e Safari no iPhone; abrir link, navegar, retornar de outro app e testar o seletor de movimento. Os testes simulados não substituem os aplicativos reais nem garantem execução em segundo plano.
