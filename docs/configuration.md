# Configuração

O CNPJ DB Runner foi desenhado para manter o `.env` pequeno. As opções operacionais ficam em arquivo persistente, e segredos ficam em `.env` ou `secrets.json`.

## Arquivos usados

Por padrão:

```txt
~/.cnpj-db-runner/config.json
~/.cnpj-db-runner/secrets.json
~/.cnpj-db-runner/state.json
```

No Docker:

```txt
/home/runner/.cnpj-db-runner/config.json
/home/runner/.cnpj-db-runner/secrets.json
/home/runner/.cnpj-db-runner/state.json
```

Volume recomendado:

```yaml
volumes:
  - ./data/runner:/home/runner/.cnpj-db-runner
```

## Papel de cada arquivo

| Arquivo | Uso |
| --- | --- |
| `.env` / `.env.docker` | Runtime básico e segredos de ambiente. |
| `config.json` | Agenda, pipeline, timezone, diretórios e opções operacionais. |
| `secrets.json` | Segredos opcionais persistidos localmente. |
| `state.json` | Estado interno do Runner. Não editar manualmente. |

## Prioridade de configuração

A configuração final é montada assim:

```txt
padrões internos
+ config.json
+ secrets.json
+ variáveis de ambiente
```

Na prática:

| Tipo | Prioridade |
| --- | --- |
| Operacional | `ENV` > `config.json` > padrão interno |
| Segredos | `ENV` > `secrets.json` > vazio |

Exemplo: se `RUNNER_PIPELINE_MODE` existir no ambiente, ele vence `pipelineMode` do `config.json`.

## Variáveis de ambiente recomendadas

O `.env` ou `.env.docker` deve ser pequeno:

```env
NODE_ENV=production
LOG_LEVEL=info
LOADER_BIN=cnpj-db-loader
POSTGRES_URL=postgres://postgres:postgres@postgres:5432/cnpj
WEBHOOK_URL=
WEBHOOK_SECRET=
FEDERAL_REVENUE_SHARE_TOKEN=
```

Use variáveis de ambiente para:

- ambiente básico (`NODE_ENV`, `LOG_LEVEL`);
- caminho do binário (`LOADER_BIN`), se necessário;
- segredos (`POSTGRES_URL`, `WEBHOOK_SECRET`, tokens).

Evite colocar no `.env`:

- cron;
- modo de pipeline;
- retries;
- diretórios;
- flags operacionais.

Esses valores devem ficar no `config.json`.

## Caminhos customizados

| Variável | Descrição |
| --- | --- |
| `CNPJ_DB_RUNNER_HOME` | Diretório base do Runner. |
| `RUNNER_CONFIG_DIR` | Alias legado para diretório base. |
| `CNPJ_DB_RUNNER_CONFIG_FILE` | Caminho completo do `config.json`. |
| `CNPJ_DB_RUNNER_SECRETS_FILE` | Caminho completo do `secrets.json`. |

Exemplo:

```bash
CNPJ_DB_RUNNER_HOME=/opt/cnpj-db-runner cnpj-db-runner print-config
```

## Chaves operacionais

Use `config keys` para listar no terminal:

```bash
npm run cli -- config keys
```

| Chave | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `pipelineMode` | string | `full_sync` | Define o nível do pipeline. |
| `syncStrategy` | string | `on_new_reference` | Decide quando executar pipeline. |
| `dryRun` | boolean | `false` | Monta/loga comandos sem executá-los. |
| `timezone` | string | `America/Sao_Paulo` | Timezone do cron. |
| `schedule.enabled` | boolean | `true` | Habilita agenda. |
| `schedule.cron` | string | `0 3,9,15,21 * * *` | Expressão cron. |
| `schedule.runOnStart` | boolean | `false` | Executa ao iniciar o processo. |
| `checkBeforePipeline` | boolean | `true` | Executa `federal-revenue check` antes do pipeline. |
| `stateDir` | string | home do Runner | Diretório do `state.json`. |
| `loader.bin` | string | `cnpj-db-loader` | Binário chamado pelo Runner. |
| `loader.forwardOutput` | boolean | `false` | Encaminha stdout/stderr do Loader para logs debug. |
| `loader.commandTimeoutMs` | integer | `0` | Timeout por comando. `0` desabilita. |
| `federalRevenue.referenceMode` | string | `latest` | `latest`, `current` ou `explicit`. |
| `federalRevenue.reference` | string opcional | vazio | Referência `YYYY-MM` quando modo é `explicit`. |
| `federalRevenue.outputDir` | string | `/data/federal-revenue` | Diretório base dos dados da Receita. |
| `federalRevenue.retries` | integer | `3` | Tentativas de download por arquivo. |
| `federalRevenue.overwrite` | boolean | `false` | Rebaixa arquivos já concluídos. |
| `federalRevenue.forceLock` | boolean | `false` | Passa `--force-lock` no `sync`. Usar com cuidado. |
| `federalRevenue.baseUrl` | string opcional | vazio | Sobrescreve URL base da Receita. |
| `import.inputDir` | string opcional | vazio | Entrada para `full_import`/`materialize_only`. |
| `import.dataset` | string opcional | vazio | Processa apenas um dataset. |
| `import.loadBatchSize` | integer | `500` | Batch de carga. |
| `import.materializeBatchSize` | integer | `50000` | Batch de materialização. |
| `import.verboseProgress` | boolean | `false` | Exibe progresso detalhado do Loader. |
| `webhook.enabled` | boolean | `false` | Habilita webhook. |
| `webhook.timeoutMs` | integer | `10000` | Timeout do POST do webhook. |

## Chaves de segredos

Use `secrets keys`:

```bash
npm run cli -- secrets keys
```

| Chave | Env equivalente | Descrição |
| --- | --- | --- |
| `postgresUrl` | `POSTGRES_URL` | URL do PostgreSQL. |
| `webhookUrl` | `WEBHOOK_URL` | URL do receptor de webhook. |
| `webhookSecret` | `WEBHOOK_SECRET` | Chave para assinatura HMAC. |
| `federalRevenueShareToken` | `FEDERAL_REVENUE_SHARE_TOKEN` | Token de compartilhamento da Receita, se usado. |

## Configuração padrão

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
  "stateDir": "~/.cnpj-db-runner",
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

## Exemplos práticos

Executar sempre no agendamento:

```bash
npm run cli -- config set syncStrategy always
```

Executar só quando detectar nova referência:

```bash
npm run cli -- config set syncStrategy on_new_reference
```

Configurar referência explícita:

```bash
npm run cli -- config set federalRevenue.referenceMode explicit
npm run cli -- config set federalRevenue.reference 2026-05
```

Voltar para última referência publicada:

```bash
npm run cli -- config set federalRevenue.referenceMode latest
npm run cli -- config unset federalRevenue.reference
```

Configurar agendamento:

```bash
npm run cli -- config set schedule.cron "0 2 * * *"
```

Ativar webhook:

```bash
npm run cli -- config set webhook.enabled true
npm run cli -- secrets set webhookUrl "https://api.exemplo.com/webhooks/cnpj-db-runner"
npm run cli -- secrets set webhookSecret "uma-chave-secreta"
```
