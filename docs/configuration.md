# Configuração do CNPJ DB Runner

A documentação do projeto fica em português. Variáveis de ambiente, flags, comandos, eventos e campos de log ficam em inglês.


## Diferença entre build e runtime

O `.env` configura o Runner em runtime, ou seja, depois que o container já iniciou.

A instalação do `@danielarndt0/cnpj-db-loader` acontece antes disso, durante o build da imagem Docker. Como o Loader está no GitHub Packages, o token deve ser passado como BuildKit secret usando `GITHUB_PACKAGES_TOKEN`.

Não coloque `GITHUB_PACKAGES_TOKEN` no `.env` do Runner.

Consulte também: [`github-packages.md`](./github-packages.md).

## Variáveis do Runner

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `NODE_ENV` | `production` | Ambiente de execução. |
| `LOG_LEVEL` | `info` | Nível mínimo de log: `trace`, `debug`, `info`, `warning`, `error`, `fatal`. |
| `LOADER_BIN` | `cnpj-db-loader` | Binário usado para chamar o CNPJ DB Loader. |
| `RUNNER_PIPELINE_MODE` | `full_sync` | Modo do pipeline. |
| `RUNNER_SYNC_STRATEGY` | `on_new_reference` | `on_new_reference` ou `always`. |
| `RUNNER_DRY_RUN` | `false` | Monta e loga os comandos sem executá-los. |
| `RUNNER_TIMEZONE` | `America/Sao_Paulo` | Timezone usado pelo agendamento. |
| `RUNNER_SCHEDULE_ENABLED` | `true` | Habilita execução contínua por cron. |
| `RUNNER_SCHEDULE_CRON` | `0 3,9,15,21 * * *` | Expressão cron com 5 campos. |
| `RUNNER_RUN_ON_START` | `false` | Executa um job assim que o container inicia. |
| `RUNNER_CHECK_BEFORE_PIPELINE` | `true` | Executa `federal-revenue check` antes do pipeline. |
| `RUNNER_STATE_DIR` | `/data/runner` | Diretório onde o estado do Runner é persistido. |
| `RUNNER_FORWARD_LOADER_OUTPUT` | `false` | Loga linhas do Loader como eventos JSON. |
| `RUNNER_COMMAND_TIMEOUT_MS` | `0` | Timeout por comando. `0` desabilita timeout. |

## Receita Federal

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `FEDERAL_REVENUE_REFERENCE_MODE` | `latest` | `latest`, `current` ou `explicit`. |
| `FEDERAL_REVENUE_REFERENCE` | vazio | Referência `YYYY-MM` quando o modo for `explicit`. |
| `FEDERAL_REVENUE_OUTPUT_DIR` | `/data/federal-revenue` | Diretório de dados do Loader. |
| `FEDERAL_REVENUE_RETRIES` | `3` | Tentativas por arquivo. |
| `FEDERAL_REVENUE_OVERWRITE` | `false` | Rebaixa arquivos já concluídos. |
| `FEDERAL_REVENUE_FORCE_LOCK` | `false` | Passa `--force-lock` ao Loader. Usar com cuidado. |
| `FEDERAL_REVENUE_BASE_URL` | vazio | Sobrescreve a URL WebDAV pública. |
| `FEDERAL_REVENUE_SHARE_TOKEN` | vazio | Sobrescreve o token público de compartilhamento. |

## Importação

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `POSTGRES_URL` | vazio | URL do PostgreSQL passada por `--db-url`. |
| `IMPORT_INPUT_DIR` | vazio | Diretório manual para `full_import` ou `materialize_only`. |
| `IMPORT_DATASET` | vazio | Dataset específico. |
| `IMPORT_LOAD_BATCH_SIZE` | `500` | Batch de carga staging. |
| `IMPORT_MATERIALIZE_BATCH_SIZE` | `50000` | Batch de materialização. |
| `IMPORT_VERBOSE_PROGRESS` | `false` | Passa `--verbose-progress`. |

## Webhook

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `WEBHOOK_ENABLED` | `false` | Habilita webhook. |
| `WEBHOOK_URL` | vazio | URL de destino. |
| `WEBHOOK_SECRET` | vazio | Secret para assinatura HMAC SHA-256. |
| `WEBHOOK_TIMEOUT_MS` | `10000` | Timeout de envio. |
