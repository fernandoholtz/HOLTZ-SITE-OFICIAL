# Atendimento inicial assistido por IA — proposta de v0.3

O objetivo é acolher visitantes, identificar necessidades, apresentar o escopo dos serviços e encaminhar a conversa a Fernando Holtz. A IA deve se identificar como assistente virtual e oferecer atendimento humano a qualquer momento.

## Arquitetura proposta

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

Nenhum serviço pago, banco de dados de conversas ou chave de API foi criado nesta versão. A configuração ocorrerá após a escolha do provedor e da política de atendimento.
