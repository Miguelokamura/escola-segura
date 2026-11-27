# Dados das APIs: funcionamento e uso
<!-- Documento arquitetural dos dois backends independentes e de seus fluxos. -->

Data da análise: 19/11/2026

## Resumo
<!-- Relação entre APIs, consumidores e banco MySQL compartilhado. -->

O repositório mantém dois backends independentes que acessam o banco MySQL:

| Backend | Implementação | Consumidores principais | Uso |
|---|---|---|---|
| API React | Express, em `react/server/src/index.js` | Interface React/Vite e aplicativo Expo | Painel, cadastro, professores, scanner e histórico |
| API Flask | Flask, em `python/app.py` | Interface Flask, integração Arduino e implantação Render | Aplicação Python e validação de leituras do Arduino |

As APIs não são um proxy uma da outra. Cada uma tem suas próprias rotas, autenticação e implementação das regras de negócio. Elas podem acessar o mesmo banco, mas precisam ter configurações compatíveis e o esquema MySQL deve conter as tabelas e colunas usadas por ambas.

## Como a API Express é aplicada
<!-- Configuração e rotas utilizadas pela aplicação React/Expo. -->

### Interface web React

O cliente em `react/client/src/main.jsx` centraliza as chamadas HTTP em uma função `api`. Ela:

- monta URLs no formato `/api/...`;
- envia e recebe JSON;
- inclui cookies de sessão (`credentials: "include"`);
- transforma respostas HTTP e erros de formato em mensagens para as telas.

Em desenvolvimento, `react/client/vite.config.js` encaminha `/api` para `http://127.0.0.1:3001`. Em outra implantação, `VITE_API_URL` pode definir a origem da API; vazio significa usar caminhos relativos, como no proxy do Vite.

As telas usam a API para restaurar a sessão e fazer login, carregar dashboard e histórico, manter cadastros de alunos e professores, consultar presenças e validar QR Codes. Dashboard e histórico atualizam os dados periodicamente.

### Aplicativo Expo

O app em `react/mobile/App.js` também chama a API Express. O endereço completo, incluindo `/api`, é configurado em `react/mobile/src/config.js`; para testes locais, o celular precisa alcançar o computador pela rede.

O login móvel chama `POST /api/mobile-login`. Se as credenciais configuradas forem aceitas, a resposta inclui uma chave móvel que o app mantém em memória e envia no cabeçalho `X-Escola-Mobile-Key`. O app usa essa chave para consultar dashboard, alunos e registros e para validar QR Codes.

### Rotas Express

As rotas abaixo são montadas sob o prefixo `/api`:

| Rota | Uso |
|---|---|
| `GET /session` | Informa o usuário associado à sessão atual. |
| `POST /login`, `POST /logout` | Inicia e encerra uma sessão de administrador ou professor. |
| `POST /mobile-login` | Valida as credenciais móveis configuradas e emite a chave móvel. |
| `GET /dashboard` | Retorna contagens do dia e os acessos mais recentes. |
| `GET /alunos`, `POST /alunos`, `PUT /alunos/:id`, `DELETE /alunos/:id` | Consulta, cadastra, atualiza e exclui alunos. |
| `POST /alunos/:id/toggle` | Ativa ou desativa um aluno. |
| `GET /qrcode/:token` | Gera a imagem PNG do QR Code de um aluno. |
| `POST /validar` | Valida um QR Code e registra a passagem. |
| `GET /registros` | Retorna o histórico recente de acessos. |
| `POST /registros/:id/justificativa` | Registra justificativa em uma tentativa negada por intervalo. |
| `GET/POST /professores`, `PUT /professores/:id`, `POST /professores/:id/toggle` | Consulta, cadastra, atualiza, ativa ou desativa professores. |
| `GET /professores/turmas` | Lista as turmas disponíveis para associação a professores. |
| `GET /professor/turmas`, `GET /professor/presencas` | Retorna turmas, acessos do dia e presenças anuais confirmadas dos alunos. |
| `POST /professor/alunos/:id/presenca` | Marca um aluno como presente ou faltou na turma do professor. A opção Presente exige entrada ativa registrada no dia. |

A chamada só fica disponível de segunda a sexta. O acumulado anual conta presenças e faltas registradas desde 1º de janeiro.

O middleware `protegido` aceita sessão de administrador ou a chave móvel configurada. As rotas de professor usam `professorProtegido`, que verifica se o perfil está ativo. A validação de aluno também checa limites de campos, turma/sala e curso técnico.

## Como a API Flask é aplicada
<!-- Rotas, páginas e autenticação da aplicação Flask original. -->

O backend Flask em `python/app.py` serve tanto páginas HTML quanto endpoints JSON. Os templates usam os arquivos estáticos em `python/static`; seus scripts chamam as rotas do mesmo servidor, sem proxy entre aplicações.

O login cria uma sessão Flask. As páginas administrativas e a maioria dos endpoints de gestão exigem administrador autenticado; as rotas de presenças exigem um professor ativo e limitam as consultas às turmas vinculadas a ele.

### Rotas de API Flask

| Rota | Uso |
|---|---|
| `GET /ping` | Health check usado para verificar se o serviço está respondendo. |
| `GET/POST /api/alunos` | Lista ou cadastra alunos. |
| `PUT/DELETE /api/alunos/:id`, `POST /api/alunos/:id/toggle` | Atualiza, exclui ou ativa/desativa um aluno. |
| `GET /api/qrcode/:token` | Gera a imagem PNG do QR Code. |
| `POST /api/validar` | Recebe o token lido pelo scanner e processa o acesso. |
| `GET/POST /api/acesso` | Recebe leituras do Arduino por parâmetros ou JSON. |
| `GET /api/registros` | Retorna o histórico de acessos. |
| `POST /api/registros/:id/justificativa` | Registra justificativa para uma tentativa elegível. |
| `GET /api/professor/turmas`, `GET /api/professor/presencas` | Retorna turmas, acessos do dia e presenças anuais confirmadas dos alunos. |
| `POST /api/professor/alunos/:id/presenca` | Marca um aluno como presente ou faltou na turma do professor. A opção Presente exige entrada ativa registrada no dia. |

A chamada só fica disponível de segunda a sexta. O acumulado anual conta presenças e faltas registradas desde 1º de janeiro.

As páginas HTML `/login`, `/`, `/alunos`, `/scanner`, `/registros`, `/professores` e `/professor` são renderizadas pelo Flask; não são endpoints da API Express.

## Fluxos principais
<!-- Exemplos dos fluxos completos de leitura por câmera e Arduino. -->

### Leitura de QR Code pela interface web

1. A câmera no React lê o texto do QR Code.
2. O cliente envia `POST /api/validar` para o Express.
3. O Express consulta o MySQL dentro de uma transação e bloqueia a linha do aluno durante a decisão.
4. A API determina entrada/saída, valida se o aluno está ativo e aplica o intervalo mínimo e as regras de atraso.
5. O resultado e o novo registro são enviados ao cliente, que exibe o status.

O app Expo usa o mesmo endpoint Express. A versão Flask tem outro endpoint de validação e lógica própria.

### Leitura pelo Arduino

1. O sketch em `cloud/arduino/esp01/EscolaSegura.ino` envia o código do QR e um identificador de evento para `/api/acesso` no serviço Flask.
2. O Flask chama a validação de acesso, grava o resultado no MySQL e responde com `liberado` e `motivo`.
3. O identificador persistente permite reconhecer reenvios do mesmo evento após uma falha de comunicação e evitar um segundo registro. A migração correspondente está em `cloud/migrar_banco.sh`.

Na implantação descrita em `cloud/DEPLOY.md`, o Render hospeda o Flask. O React/Express continua sendo um serviço diferente.

## Banco e configuração
<!-- Separação dos arquivos de ambiente e das regras de conexão dos backends. -->

Ambos os backends leem parâmetros de conexão MySQL do ambiente, mas com arquivos de exemplo separados:

- Flask local: `python/.env.example`; variáveis carregadas por `python/config.py`.
- Express local: `react/server/.env.example`.
- Produção Flask: variáveis configuradas no serviço Render, conforme `cloud/DEPLOY.md`.
- Cliente móvel: URL da API em `react/mobile/src/config.js`.

Os dois backends devem apontar para o banco correto. Não coloque senhas, chaves de sessão ou certificados nos arquivos versionados; use os arquivos `.env` locais ignorados pelo Git ou o gerenciador de variáveis/segredos do serviço.

## Autenticação, erros e observações operacionais
<!-- Segurança, autorização e cuidados operacionais das integrações. -->

- O Express usa sessões HTTP com cookie e exige `SESSION_SECRET`. Para produção, sua configuração de cookie depende de `NODE_ENV`; CORS é limitado às origens informadas em `CORS_ORIGINS`.
- O Express usa `DB_SSL_CA` ou `DB_SSL_CA_B64` para validar o certificado MySQL quando configurado. O Flask também aceita certificado CA e define timeout de conexão.
- As rotas de validação Flask (`/api/validar` e `/api/acesso`) e Express (`/api/validar`) não exigem sessão de navegador no próprio endpoint. A interface React controla a navegação autenticada no cliente, o que não substitui autorização no servidor. Em implantação acessível pela internet, avalie autenticação/autorização apropriada para scanners e dispositivos.
- No Express, a chave móvel é aceita pelo middleware `protegido`, que também protege operações administrativas; o middleware não diferencia permissões móveis das permissões de administrador. Restrinja esse acesso a operações necessárias ao app antes de tratar a chave como credencial de menor privilégio.
- A chave móvel é uma credencial de acesso: use HTTPS fora da rede local, mantenha-a privada e configure sua rotação no serviço e no aplicativo quando necessário.
- As regras de validação e os endpoints existem em dois backends. Alterar regras em apenas um deles pode causar resultados diferentes entre a aplicação Flask/Arduino e a aplicação React/Express.
- Problemas de conexão com o MySQL podem fazer rotas de negócio falharem mesmo quando o processo HTTP está ativo. `/ping` verifica o Flask, mas não garante por si só que o banco ou todas as consultas estejam funcionando.

## Iniciar localmente
<!-- Comandos essenciais para subir os serviços locais. -->

Na pasta `react`, instale as dependências e execute a API Express e o cliente em terminais separados:

```bash
npm install
npm run dev:server
npm run dev:client
```

Para executar Flask, configure as dependências listadas em `python/requirements.txt`, prepare `python/.env` e inicie `app.py` a partir da pasta `python`. O app Expo requer configuração de uma URL acessível pelo celular. O guia de implantação do Flask e Arduino está em [`../cloud/DEPLOY.md`](../cloud/DEPLOY.md).
