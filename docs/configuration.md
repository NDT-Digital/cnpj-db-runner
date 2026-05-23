# Configuração

O Runner separa configuração operacional de segredos.

```txt
config.json   agenda, pipeline, logs, diretórios e comportamento
secrets.json  banco, webhook secret e tokens opcionais
.env          runtime básico e alternativa para segredos
state.json    estado interno do Runner
```

## Localização padrão

Local:

```txt
~/.cnpj-db-runner
```

Docker:

```txt
/home/runner/.cnpj-db-runner
```

O caminho pode ser sobrescrito por:

```env
CNPJ_DB_RUNNER_HOME=/caminho/customizado
```

## `.env` recomendado

```env
NODE_ENV=production
LOG_LEVEL=info
LOG_FORMAT=json
LOADER_BIN=cnpj-db-loader

POSTGRES_URL=postgres://postgres:postgres@postgres:5432/cnpj
WEBHOOK_URL=
WEBHOOK_SECRET=
FEDERAL_REVENUE_SHARE_TOKEN=
```

O `.env` deve ser pequeno. Preferencialmente, deixe agenda, pipeline, retries, diretórios e formato de log no `config.json`.

## `config.json`

Exemplo simplificado:

```json
{
  "version": 1,
  "pipelineMode": "full_sync",
  "syncStrategy": "on_new_reference",
  "dryRun": false,
  "timezone": "America/Sao_Paulo",
  "output": {
    "logFormat": "json"
  },
  "schedule": {
    "enabled": true,
    "cron": "0 3,9,15,21 * * *",
    "runOnStart": false
  },
  "federalRevenue": {
    "referenceMode": "latest",
    "outputDir": "/data/federal-revenue",
    "retries": 3,
    "overwrite": false,
    "forceLock": false
  }
}
```

## Chaves operacionais principais

| Chave                     | Valores                      | Descrição                                           |
| ------------------------- | ---------------------------- | --------------------------------------------------- |
| `pipelineMode`            | ver `docs/pipelines.md`      | Pipeline padrão.                                    |
| `syncStrategy`            | `on_new_reference`, `always` | Estratégia para evitar ou permitir reprocessamento. |
| `dryRun`                  | `true`, `false`              | Monta comandos sem executar o Loader.               |
| `timezone`                | IANA timezone                | Timezone usado pelo cron.                           |
| `output.logFormat`        | `json`, `pretty`             | Formato padrão dos logs.                            |
| `schedule.enabled`        | `true`, `false`              | Liga/desliga schedule.                              |
| `schedule.cron`           | cron                         | Expressão cron.                                     |
| `schedule.runOnStart`     | `true`, `false`              | Roda uma vez ao iniciar.                            |
| `checkBeforePipeline`     | `true`, `false`              | Executa check antes da pipeline.                    |
| `stateDir`                | caminho                      | Diretório do `state.json`.                          |
| `loader.bin`              | comando                      | Binário chamado pelo Runner.                        |
| `loader.forwardOutput`    | `true`, `false`              | Encaminha stdout/stderr do Loader para logs.        |
| `loader.commandTimeoutMs` | número                       | Timeout por comando. `0` desativa.                  |

## Configurar pelo CLI

```bash
npm run cli -- config set output.logFormat pretty
npm run cli -- config set pipelineMode check_only
npm run cli -- config set schedule.cron "0 3,9,15,21 * * *"
```

## Overrides por execução

O `config.json` define o padrão. Alguns comandos aceitam override temporário:

```bash
npm run cli -- once --pipeline-mode full_sync --log-format pretty
npm run cli -- schedule --log-format json
```

Esses overrides não alteram o arquivo `config.json`.
