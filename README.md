# CNPJ DB Runner

Executor e orquestrador **Docker-first** para o [`@danielarndt0/cnpj-db-loader`](https://www.npmjs.com/package/@danielarndt0/cnpj-db-loader).

O Runner não reimplementa a lógica do Loader. Ele agenda execuções, monta os comandos do `cnpj-db-loader`, captura `stdout`/`stderr`, registra logs JSON estruturados, mantém estado local e pode enviar webhooks para outros sistemas.

## Para que serve

Use o CNPJ DB Runner quando você quiser deixar o processo do CNPJ DB Loader rodando como serviço contínuo, principalmente em Docker.

Responsabilidades do Runner:

- executar o Loader por CLI;
- rodar uma vez ou por agenda cron;
- evitar execução concorrente no nível do Runner;
- manter estado da última referência consultada/processada;
- gerar logs estruturados em `stdout`;
- enviar webhook opcional;
- centralizar configuração operacional em `config.json`.

Responsabilidades do Loader:

- consultar a Receita Federal;
- baixar ZIPs;
- extrair, validar e sanitizar arquivos;
- importar dados no PostgreSQL;
- materializar tabelas finais.

## Requisitos

- Node.js `>=20`
- npm
- PostgreSQL acessível pelo Loader
- Docker e Docker Compose para execução em container

O Loader é instalado como dependência npm pública:

```txt
@danielarndt0/cnpj-db-loader
```

## Instalação local

```bash
npm install
```

Validar o projeto:

```bash
npm run check
```

Verificar se o Loader está disponível:

```bash
npm run loader:version
```

## Uso local da CLI

Durante o desenvolvimento:

```bash
npm run cli -- <command>
```

Exemplos:

```bash
npm run cli -- --help
npm run cli -- init
npm run cli -- doctor
npm run cli -- print-config
npm run cli -- once
```

Após build:

```bash
npm run build
node dist/index.js <command>
```

Se instalado como binário:

```bash
cnpj-db-runner <command>
cdr <command>
```

## Início rápido

### 1. Criar arquivos iniciais

```bash
npm run cli -- init
```

Isso cria:

```txt
~/.cnpj-db-runner/config.json
~/.cnpj-db-runner/secrets.json
```

### 2. Configurar PostgreSQL

Via `secrets.json`:

```bash
npm run cli -- secrets set postgresUrl "postgres://postgres:postgres@localhost:5432/cnpj"
```

Ou via `.env`:

```env
POSTGRES_URL=postgres://postgres:postgres@localhost:5432/cnpj
```

### 3. Conferir configuração final

```bash
npm run cli -- print-config
```

### 4. Rodar uma execução manual

```bash
npm run cli -- once
```

### 5. Rodar em modo contínuo

```bash
npm run cli -- schedule
```

Sem argumentos, o Runner também inicia em modo `schedule`:

```bash
npm run cli
```

## Docker

Crie um `.env.docker` com os segredos/runtime necessários:

```env
NODE_ENV=production
LOG_LEVEL=info
LOADER_BIN=cnpj-db-loader
POSTGRES_URL=postgres://postgres:postgres@postgres:5432/cnpj
WEBHOOK_URL=
WEBHOOK_SECRET=
FEDERAL_REVENUE_SHARE_TOKEN=
```

Subir:

```bash
docker compose up -d --build
```

Criar configuração no volume Docker:

```bash
docker compose run --rm cnpj-db-runner init
```

Rodar uma execução manual:

```bash
docker compose run --rm cnpj-db-runner once
```

Ver logs:

```bash
docker compose logs -f cnpj-db-runner
```

## Comandos principais

| Comando | Descrição |
| --- | --- |
| `schedule` | Inicia o Runner em modo contínuo usando o cron configurado. |
| `once` | Executa uma rodada manual e encerra. |
| `doctor` | Executa validação básica usando o `doctor` do Loader. |
| `print-config` | Mostra a configuração final com segredos mascarados. |
| `init` | Cria `config.json` e `secrets.json`. |
| `config ...` | Gerencia configurações operacionais. |
| `secrets ...` | Gerencia segredos opcionais. |

Veja a documentação completa de comandos em [`docs/commands.md`](docs/commands.md).

## Configuração

A configuração operacional deve ficar em:

```txt
~/.cnpj-db-runner/config.json
```

No Docker:

```txt
/home/runner/.cnpj-db-runner/config.json
```

Segredos podem ficar em `.env`, `.env.docker` ou:

```txt
~/.cnpj-db-runner/secrets.json
```

O `.env` deve ser pequeno. Agenda, pipeline, retries, diretórios e comportamento do Runner devem ficar no `config.json`.

## Documentação

| Documento | Conteúdo |
| --- | --- |
| [`docs/getting-started.md`](docs/getting-started.md) | Começo rápido local e Docker. |
| [`docs/commands.md`](docs/commands.md) | Todos os comandos, flags e exemplos. |
| [`docs/workflows.md`](docs/workflows.md) | Fluxos recomendados de uso e operação. |
| [`docs/configuration.md`](docs/configuration.md) | Arquivos, chaves, precedência e exemplos de configuração. |
| [`docs/pipelines.md`](docs/pipelines.md) | Modos de pipeline e quando usar cada um. |
| [`docs/loader-integration.md`](docs/loader-integration.md) | Como o Runner monta comandos do CNPJ DB Loader. |
| [`docs/docker.md`](docs/docker.md) | Dockerfile, Compose, volumes e publicação da imagem. |
| [`docs/events-and-webhooks.md`](docs/events-and-webhooks.md) | Eventos, logs, payloads e assinatura de webhook. |
| [`docs/modules.md`](docs/modules.md) | Visão dos módulos internos do projeto. |
| [`docs/development.md`](docs/development.md) | Scripts, CI, release e desenvolvimento. |

## Scripts npm

| Script | Descrição |
| --- | --- |
| `npm run cli -- <command>` | Executa a CLI local em TypeScript. |
| `npm run build` | Compila TypeScript para `dist`. |
| `npm start` | Executa `node dist/index.js`. |
| `npm run once` | Executa uma rodada única. |
| `npm run doctor` | Executa o doctor do Runner. |
| `npm run print-config` | Imprime a configuração final. |
| `npm run typecheck` | Validação TypeScript. |
| `npm run lint` | ESLint. |
| `npm test` | Testes com Vitest. |
| `npm run check` | Executa `typecheck`, `lint` e `build`. |
| `npm run format` | Formata com Prettier. |
| `npm run loader:version` | Mostra versão do CNPJ DB Loader. |
| `npm run loader:doctor` | Executa diretamente `cnpj-db-loader doctor`. |

## Publicação Docker

A imagem é publicada no GitHub Container Registry quando uma tag `v*.*.*` é enviada.

Exemplo:

```bash
git tag v1.0.0
git push origin v1.0.0
```

Imagem esperada:

```txt
ghcr.io/ndt-digital/cnpj-db-runner
```

## Licença

MIT
