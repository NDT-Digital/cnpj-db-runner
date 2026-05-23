# Configuração do CNPJ DB Runner

A partir desta versão, o `.env` fica pequeno. Ele deve guardar apenas runtime básico e segredos. A configuração operacional do Runner fica em arquivo persistente.

## Onde ficam os arquivos

Por padrão, o Runner usa:

```txt
~/.cnpj-db-runner/config.json
~/.cnpj-db-runner/secrets.json
~/.cnpj-db-runner/state.json
```

No Docker, o projeto define:

```txt
/home/runner/.cnpj-db-runner
```

E o `docker-compose.yml` monta esse diretório em:

```txt
./data/runner:/home/runner/.cnpj-db-runner
```

## Papel de cada arquivo

| Arquivo        | Uso                                                           |
| -------------- | ------------------------------------------------------------- |
| `.env`         | Ambiente básico e segredos de runtime.                        |
| `config.json`  | Agenda, pipeline, timezone, diretórios e opções operacionais. |
| `secrets.json` | Alternativa opcional para guardar segredos fora do `.env`.    |
| `state.json`   | Estado interno do Runner, como última referência processada.  |

## `.env` recomendado

```env
NODE_ENV=production
LOG_LEVEL=info
LOADER_BIN=cnpj-db-loader

POSTGRES_URL=postgres://postgres:postgres@postgres:5432/cnpj
WEBHOOK_URL=
WEBHOOK_SECRET=
FEDERAL_REVENUE_SHARE_TOKEN=
```

O token do GitHub Packages não é configuração de runtime do Runner. Para instalação local, use `.env.npm` + `npm run npmrc:setup`, que gera um `.npmrc` local do projeto ignorado pelo Git. Para Docker, use o token apenas durante o build da imagem.

## Criar a configuração inicial

Local:

```bash
cnpj-db-runner init
```

Docker Compose:

```bash
docker compose run --rm cnpj-db-runner init
```

Esse comando cria:

```txt
config.json
secrets.json
```

Sem sobrescrever arquivos existentes.

Para recriar os arquivos:

```bash
cnpj-db-runner init --force
```

## Ver caminhos usados pelo Runner

```bash
cnpj-db-runner config path
cnpj-db-runner secrets path
```

No Docker:

```bash
docker compose run --rm cnpj-db-runner config path
docker compose run --rm cnpj-db-runner secrets path
```

## Ver configuração final

```bash
cnpj-db-runner print-config
```

Esse comando mostra a configuração final carregada, mesclando:

```txt
valores padrão + config.json + secrets.json + env
```

Segredos aparecem mascarados.

## Alterar configurações pelo CLI

Exemplos:

```bash
cnpj-db-runner config set pipelineMode full_sync
cnpj-db-runner config set syncStrategy on_new_reference
cnpj-db-runner config set schedule.cron "0 3,9,15,21 * * *"
cnpj-db-runner config set schedule.runOnStart false
cnpj-db-runner config set federalRevenue.outputDir /data/federal-revenue
cnpj-db-runner config set federalRevenue.retries 3
cnpj-db-runner config set federalRevenue.referenceMode latest
```

No Docker:

```bash
docker compose run --rm cnpj-db-runner config set schedule.cron "0 3,9,15,21 * * *"
```

Depois disso, a configuração fica salva em `config.json`.

## Alterar segredos pelo CLI

Você pode usar `.env` ou `secrets.json`. Se usar `secrets.json`:

```bash
cnpj-db-runner secrets set postgresUrl "postgres://postgres:postgres@postgres:5432/cnpj"
cnpj-db-runner secrets set webhookUrl "https://example.com/webhooks/cnpj-db-runner"
cnpj-db-runner secrets set webhookSecret "change-me"
cnpj-db-runner secrets set federalRevenueShareToken "token"
```

No Docker:

```bash
docker compose run --rm cnpj-db-runner secrets set postgresUrl "postgres://postgres:postgres@postgres:5432/cnpj"
```

O arquivo `secrets.json` é salvo com permissão `0600` quando o sistema operacional permitir.

## Ordem de prioridade

Quando a mesma configuração existir em mais de um lugar, a prioridade é:

```txt
.env > secrets.json > config.json > padrão interno
```

Para segredos:

```txt
POSTGRES_URL > secrets.postgresUrl
WEBHOOK_URL > secrets.webhookUrl
WEBHOOK_SECRET > secrets.webhookSecret
FEDERAL_REVENUE_SHARE_TOKEN > secrets.federalRevenueShareToken
```

## Chaves do config.json

Para listar todas as chaves aceitas:

```bash
cnpj-db-runner config keys
```

Principais chaves:

```txt
pipelineMode
syncStrategy
dryRun
timezone
schedule.enabled
schedule.cron
schedule.runOnStart
checkBeforePipeline
stateDir
loader.bin
loader.forwardOutput
loader.commandTimeoutMs
federalRevenue.referenceMode
federalRevenue.reference
federalRevenue.outputDir
federalRevenue.retries
federalRevenue.overwrite
federalRevenue.forceLock
federalRevenue.baseUrl
import.inputDir
import.dataset
import.loadBatchSize
import.materializeBatchSize
import.verboseProgress
webhook.enabled
webhook.timeoutMs
```

## Chaves do secrets.json

```bash
cnpj-db-runner secrets keys
```

Chaves aceitas:

```txt
postgresUrl
webhookUrl
webhookSecret
federalRevenueShareToken
```

## Configuração padrão gerada

```json
{
  "version": 1,
  "pipelineMode": "full_sync",
  "syncStrategy": "on_new_reference",
  "dryRun": false,
  "timezone": "America/Sao_Paulo",
  "schedule": {
    "enabled": true,
    "cron": "0 3,9,15,21 * * *",
    "runOnStart": false
  },
  "checkBeforePipeline": true,
  "stateDir": "/home/runner/.cnpj-db-runner",
  "loader": {
    "bin": "cnpj-db-loader",
    "forwardOutput": false,
    "commandTimeoutMs": 0
  },
  "federalRevenue": {
    "referenceMode": "latest",
    "outputDir": "/data/federal-revenue",
    "retries": 3,
    "overwrite": false,
    "forceLock": false
  },
  "import": {
    "loadBatchSize": 500,
    "materializeBatchSize": 50000,
    "verboseProgress": false
  },
  "webhook": {
    "enabled": false,
    "timeoutMs": 10000
  }
}
```

## Usar outro diretório de configuração

Se quiser mudar o diretório padrão:

```env
CNPJ_DB_RUNNER_HOME=/caminho/para/.cnpj-db-runner
```

Também é possível apontar arquivos específicos:

```env
CNPJ_DB_RUNNER_CONFIG_FILE=/caminho/config.json
CNPJ_DB_RUNNER_SECRETS_FILE=/caminho/secrets.json
```
