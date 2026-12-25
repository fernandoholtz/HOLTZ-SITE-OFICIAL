# Atendimento inicial automatizado — v0.3 e evolução futura

O objetivo é acolher visitantes, identificar necessidades, apresentar o escopo dos serviços e encaminhar a conversa a Fernando Holtz. A IA deve se identificar como assistente virtual e oferecer atendimento humano a qualquer momento.

## Piloto v0.3 implementado

O atendimento lateral usa um classificador local de intenções e respostas revisadas em PT-BR, EN e ES. Não usa modelo generativo, serviço externo, chave de API, armazenamento de transcrições nem solicita dados pessoais. Os preços são obtidos do catálogo do próprio site, em BRL e com a ressalva de orçamento final. O assunto e a conversa ficam apenas em memória/DOM por página; a opção de reiniciar apaga o histórico.

O visitante pode pedir contato humano a qualquer momento. O encaminhamento prepara somente uma mensagem editável, com o serviço de interesse se identificado, sem anexar o histórico completo. A transmissão ocorre somente quando o visitante abre conscientemente um canal externo. Um atacante pode modificar o próprio navegador, mas não há serviço, credencial ou ação privilegiada acessível. O classificador pode não entender uma pergunta; não existe garantia de invulnerabilidade absoluta.

Referências de conformidade consultadas em 25/12/2026:
- [LGPD (Lei nº 13.709/2018, texto compilado)](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm): finalidade, necessidade, transparência e segurança, entre outros princípios.
- [ANPD: padrões ibero-americanos para uso de dados pessoais em IA](https://www.gov.br/anpd/pt-br/assuntos/noticias/rede-ibero-americana-de-protecao-de-dados-presidida-pela-anpd-aprova-padroes-para-uso-de-ia).
- [PL 2338/2023 (tramitação na Câmara)](https://www.camara.leg.br/proposicoesWeb/fichadetramitacao/?idProposicao=2487262): proposta legislativa, não tratada como lei vigente nesta avaliação.
- [Regulamento europeu de IA, artigo 50](https://eur-lex.europa.eu/eli/reg/2024/1689): referência internacional para transparência quando aplicável.
- [Cloudflare Workers AI — preços e limites](https://developers.cloudflare.com/workers-ai/platform/pricing/): possível fornecedor generativo futuro com cota gratuita sujeita a limites e condições; não conectado no piloto.

O aviso de privacidade foi atualizado para descrever o funcionamento real do piloto. A adequação integral depende dos processos posteriores ao encaminhamento humano e de revisão jurídica antes do lançamento comercial internacional.

## Arquitetura proposta para uma fase generativa

1. **GitHub Pages:** interface de chat leve, com três idiomas, sem credenciais e com estado da conversa limitado à sessão.
2. **API própria (serverless):** recebe mensagens, valida formato e tamanho, limita requisições e custos, adiciona as instruções comerciais e chama o provedor de IA. Pode ser hospedada em uma Supabase Edge Function ou outro serviço de back-end escolhido na próxima fase.
3. **Provedor de IA:** credencial guardada em variáveis/segredos do ambiente no servidor. Nenhuma chave no HTML, JavaScript, código público, URL ou localStorage. O provedor e o modelo ainda devem ser decididos.
4. **Base de conhecimento:** descrições aprovadas de serviços, referências de investimento, FAQ, limites, horários de disponibilidade, canais e método de trabalho. Começar com instruções e conteúdo curado; não é necessário treinar um modelo do zero para o MVP.
5. **Encaminhamento humano:** quando solicitado, quando a pergunta exceder o escopo, ou após captar objetivo, tipo de serviço e contexto, oferecer WhatsApp ou e-mail com resumo revisável pelo visitante. Não enviar conversas nem dados automaticamente sem escolha explícita.

## Segurança e privacidade

- Validar entrada e saída, restringir CORS às origens autorizadas (não substitui autenticação nem limitação), estabelecer limites de requisições, de tokens e de orçamento; adotar proteção antispam adequada.
- Não permitir que o modelo execute ações, consulte credenciais, invente preços, feche contratos, aceite pagamentos ou ofereça acesso a sistemas.
- Evitar envio/coleta de senhas, documentos, dados sensíveis ou segredos de projetos. Definir finalidade, retenção e descarte de logs antes de conectar um serviço externo.
- Preparar aviso de privacidade específico, entrada informada para o chat e mecanismo para atendimento humano sem usar IA.
- Tratar mensagens e conteúdo retornado como dados não confiáveis; renderizar como texto e não como HTML. Não permitir ferramentas arbitrárias nem confiar em instruções do visitante para alterar as regras.
- Atualizar a CSP para autorizar somente a origem da API escolhida quando houver integração real. O site estático atual não transmite conversas.

## Critérios de homologação

- Resposta curta, cordial, no idioma selecionado; informa que é IA e oferece encaminhamento ao responsável.
- Sem respostas fictícias sobre experiência, disponibilidade, preços definitivos ou prazos garantidos.
- Testar mensagens abusivas, prompt injection, ausência de rede, limite de uso, indisponibilidade do modelo e opção de falar diretamente com Fernando.
- Medir latência, custo por conversa e taxa de encaminhamento sem coletar informação desnecessária.

Nenhum serviço pago, banco de dados de conversas ou chave de API foi criado nesta versão. A configuração de uma IA generativa ocorrerá após a escolha do provedor, análise de privacidade, política de atendimento e limites de custo.
