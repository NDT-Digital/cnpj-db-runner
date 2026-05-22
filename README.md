# CNPJ DB Runner

Executor Docker-first para o **CNPJ DB Loader**.

O Runner não substitui o Loader. Ele agenda execuções, monta comandos, chama o binário `cnpj-db-loader`, captura `stdout`/`stderr`, gera logs JSON estruturados e, opcionalmente, envia webhooks.

## Objetivo

```txt
CNPJ DB Runner
  agenda execuções
  executa comandos do CNPJ DB Loader
  captura stdout/stderr
  registra logs estruturados
  evita jobs simultâneos
  persiste estado simples da última referência processada
  dispara webhook opcional
  roda continuamente em Docker
```

## Stack

- Node.js `>=20`
- TypeScript
- Docker
- Sem UI
- Sem Redis obrigatório
- Sem e-mail
- Sem dependências runtime obrigatórias

## Estrutura

```txt
.
├── src
│   ├── config
│   ├── loader
│   ├── logging
│   ├── runner
│   ├── scheduler
│   ├── utils
│   └── index.ts
├── docs
├── docker-compose.yml
├── Dockerfile
├── .env.example
└── package.json
```

## Comandos principais

Instale as dependências do projeto:

```bash
npm install
```

Rode em desenvolvimento:

```bash
npm run dev
```

Execute uma sincronização manual:

```bash
npm run once
```

Execute o doctor do Loader:

```bash
npm run doctor
```

Mostre a configuração carregada, com secrets mascarados:

```bash
npm run print-config
```

Build:

```bash
npm run build
```

Produção local após build:

```bash
npm start
```

## Docker

Copie o `.env.example`:

```bash
cp .env.example .env
```

Como o `@danielarndt0/cnpj-db-loader` está no GitHub Packages, exporte um token antes do build da imagem:

```bash
export GITHUB_PACKAGES_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx
```

Esse token é usado apenas no build para instalar o Loader. Ele não deve ficar no `.env` de runtime.

Suba com Docker Compose:

```bash
docker compose up -d --build
```

Acompanhe os logs:

```bash
docker compose logs -f cnpj-db-runner
```

Execute uma rodada manual dentro do container:

```bash
docker compose run --rm cnpj-db-runner once
```

## Imagem Docker

Por padrão, o Dockerfile instala o Loader globalmente usando:

```txt
@danielarndt0/cnpj-db-loader@2.2.0
```

Como esse pacote fica no GitHub Packages, o build deve receber o token por BuildKit secret:

```bash
export GITHUB_PACKAGES_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx

docker build \
  --secret id=github_token,env=GITHUB_PACKAGES_TOKEN \
  --build-arg LOADER_PACKAGE=@danielarndt0/cnpj-db-loader@2.2.0 \
  --build-arg GITHUB_NPM_SCOPE=@danielarndt0 \
  -t cnpj-db-runner:latest .
```

Também é possível apontar `LOADER_BIN` para outro binário ou script:

```env
LOADER_BIN=cdl
```

Leia também: [`docs/github-packages.md`](docs/github-packages.md).


## Como pensar o `.env`

O `.env` do Runner é configuração de runtime, ou seja, o que o container usa depois que a imagem já foi construída.

Pense nele em 5 blocos:

1. **Runtime e logs**: `NODE_ENV`, `LOG_LEVEL` e `LOADER_BIN`.
2. **Comportamento do Runner**: agenda, estratégia, dry-run, timeout e diretório de estado.
3. **Receita Federal**: referência, diretório dos dados, retries e flags especiais do Loader.
4. **Banco/importação**: `POSTGRES_URL` e opções de batch/dataset.
5. **Webhook**: envio opcional de eventos para outro sistema.

O token do GitHub Packages não entra nesse `.env`, porque ele é usado no build da imagem, não na execução do container.

## Configuração mínima de produção

```env
NODE_ENV=production
LOG_LEVEL=info
LOADER_BIN=cnpj-db-loader

RUNNER_PIPELINE_MODE=full_sync
RUNNER_SYNC_STRATEGY=on_new_reference
RUNNER_SCHEDULE_ENABLED=true
RUNNER_SCHEDULE_CRON=0 3,9,15,21 * * *
RUNNER_TIMEZONE=America/Sao_Paulo

FEDERAL_REVENUE_REFERENCE_MODE=latest
FEDERAL_REVENUE_OUTPUT_DIR=/data/federal-revenue
FEDERAL_REVENUE_RETRIES=3

POSTGRES_URL=postgres://postgres:postgres@postgres:5432/cnpj
```

## Modos de pipeline

| Mode | Descrição |
| --- | --- |
| `check_only` | Executa apenas `federal-revenue check`. |
| `download_only` | Executa download da referência. |
| `download_extract` | Download + extração. |
| `download_extract_validate` | Download + extração + validação. |
| `download_extract_validate_sanitize` | Download + extração + validação + sanitização. |
| `load_only` | Download + preparação + `import load`. |
| `materialize_only` | Executa `import materialize` a partir de uma pasta sanitizada. |
| `full_import` | Executa `import` a partir de uma pasta sanitizada. |
| `full_sync` | Executa `federal-revenue sync`. Recomendado para produção. |

## Estratégia de sincronização

```env
RUNNER_SYNC_STRATEGY=on_new_reference
```

Com `on_new_reference`, o Runner executa o `check`, extrai a referência `YYYY-MM` da saída do Loader e compara com o estado persistido em `/data/runner/state.json`.

- Se a referência for nova, executa o pipeline.
- Se for a mesma última referência processada com sucesso, registra `no_new_reference` e encerra o job.

Para executar sempre em todo agendamento:

```env
RUNNER_SYNC_STRATEGY=always
```

## Logs

Os logs são emitidos em JSON por linha:

```json
{"timestamp":"2026-05-22T18:30:00.000Z","level":"info","service":"cnpj-db-runner","event":"pipeline_started","jobId":"job_20260522_183000","message":"Pipeline iniciado."}
```

Campos sensíveis como `POSTGRES_URL`, `WEBHOOK_SECRET` e `FEDERAL_REVENUE_SHARE_TOKEN` são mascarados nos logs e webhooks.

## Webhook opcional

```env
WEBHOOK_ENABLED=true
WEBHOOK_URL=https://example.com/webhooks/cnpj-db-runner
WEBHOOK_SECRET=change-me
```

Quando `WEBHOOK_SECRET` estiver configurado, o Runner envia o header:

```txt
x-runner-signature: sha256=<hmac>
```

Eventos enviados:

- `new_reference_found`
- `pipeline_finished`
- `pipeline_failed`
- `loader_command_failed`

## Observação importante

O Runner trata o exit code do Loader como fonte de verdade. Se o Loader retornar `1`, o Runner marca o comando e o pipeline como falhos.
