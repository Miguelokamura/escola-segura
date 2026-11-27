# EscolaSegura
<!-- Visão geral das aplicações e dos componentes separados do projeto. -->

O projeto está separado em duas aplicações independentes:

- `python/`: versão original em Flask/Python.
- `react/`: aplicação web React/Vite com API Express e app Expo.
- `cloud/`: implantação do Flask, migração MySQL e integração Arduino/ESP-01.

# React + JavaScript
<!-- Arquitetura JavaScript usada pelo painel web e pelo aplicativo móvel. -->

Esta migração mantém as funcionalidades do projeto Flask em uma arquitetura JavaScript: React/Vite no cliente e Express/MySQL no servidor. Os arquivos Python originais foram preservados.

## Executar
<!-- Fluxo rápido para preparar banco, dependências e processos locais. -->

1. Entre na pasta `react`: `cd react`.
2. Copie `server/.env.example` para `server/.env` e preencha a senha do MySQL.
3. Use `server/database.sql` para criar o banco.
   Em bancos já existentes, execute `server/migration_presenca_alunos.sql`. Se a tabela já tiver sido criada pela versão anterior da chamada, execute também `server/migration_status_presenca_alunos.sql`.
4. Instale as dependências: `npm install`.
5. Em terminais separados, execute `npm run dev:server` e `npm run dev:client`.
6. Acesse a URL mostrada pelo Vite (normalmente `http://localhost:5173`).

O proxy do Vite encaminha automaticamente chamadas `/api` para a API em `http://localhost:3001`.

## Iniciar pela IDE
<!-- Organização das tarefas disponíveis no VS Code. -->

No VS Code, execute **Terminal → Run Task** e escolha as tarefas criadas para Python ou React. Para React, inicie primeiro **React: iniciar API** e depois **React: iniciar interface**. Abra a URL exibida pelo Vite (em geral `http://localhost:5173`).

A versão Flask pode ser aberta em `http://localhost:5000` após executar **Python: iniciar Flask**.

## App para celular (Expo)
<!-- Requisitos de rede e configuração do cliente móvel local. -->

O app Expo está em `react/mobile`. Edite `react/mobile/src/config.js` com o IP local do computador que está executando a API. Com celular e computador na mesma rede Wi-Fi, execute:

```bash
cd react/mobile
npm start -- --clear
```

Abra o Expo Go no celular e leia o QR Code exibido. A tarefa **React: iniciar API** deve continuar em execução.

## Credenciais locais do React
<!-- Segurança das credenciais usadas pelas aplicações JavaScript locais. -->

O login da interface React usa os administradores cadastrados no banco. Configure as credenciais necessárias ao app móvel em variáveis de ambiente no arquivo local `react/server/.env`; não grave senhas no código.

## Implantação em nuvem
<!-- Referência para os procedimentos administrativos de banco e hospedagem. -->

Os arquivos de implantação do Flask, migração MySQL e Arduino estão em `cloud/`. Consulte [`cloud/DEPLOY.md`](cloud/DEPLOY.md) para instruções de configuração do banco Aiven, implantação no Render e conexão do ESP-01.

## Organização do repositório
<!-- Resume as responsabilidades de cada diretório principal. -->

- `python/`: aplicação Flask, templates, arquivos estáticos e testes da versão Python.
- `react/client/`: interface web React.
- `react/server/`: API Express, esquema e migrações do banco.
- `react/mobile/`: aplicativo Expo para celular.
- `cloud/`: configuração de implantação e integração do Arduino.

Dependências instaladas (`node_modules`), builds, caches e credenciais locais não fazem parte do código versionado.

Para entender os endpoints e os fluxos entre as interfaces, os servidores e o banco, consulte [Dados das APIs](react/DADOS_DAS_API.md).
