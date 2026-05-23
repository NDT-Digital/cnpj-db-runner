# Integração com o CNPJ DB Loader

O Runner executa o Loader por CLI. Ele não chama APIs internas do Loader e não manipula manualmente os manifestos do Loader.

## Binário chamado

Configuração:

```bash
npm run cli -- config set loader.bin cnpj-db-loader
```

Ou via env:

```env
LOADER_BIN=cnpj-db-loader
```

O binário padrão é:

```txt
cnpj-db-loader
```

O pacote `@danielarndt0/cnpj-db-loader` é dependência npm pública do Runner.

## Mapeamento de configuração para flags do Loader

| Configuração do Runner | Flag/argumento do Loader | Observação |
| --- | --- | --- |
| `federalRevenue.referenceMode=latest` | nenhum | Loader escolhe última referência publicada. |
| `federalRevenue.referenceMode=current` | `--current` | Usa mês calendário atual. |
| `federalRevenue.referenceMode=explicit` + `reference` | `<reference>` | Passa referência posicional `YYYY-MM`. |
| `federalRevenue.baseUrl` | `--base-url` | Sobrescreve URL base. |
| `federalRevenueShareToken` | `--share-token` | Vem de env ou `secrets.json`. |
| `federalRevenue.outputDir` | `--output` | Diretório raiz de dados. |
| `federalRevenue.retries` | `--retries` | Tentativas por arquivo. |
| `federalRevenue.overwrite` | `--overwrite` | Rebaixa arquivos já concluídos. |
| `federalRevenue.forceLock` | `--force-lock` | Usado no `sync`. Cuidado em produção. |
| `postgresUrl` / `POSTGRES_URL` | `--db-url` | URL do PostgreSQL. |
| `import.dataset` | `--dataset` | Processa dataset específico. |
| `import.loadBatchSize` | `--load-batch-size` | Batch de carga. |
| `import.materializeBatchSize` | `--materialize-batch-size` | Batch de materialização. |
| `import.verboseProgress` | `--verbose-progress` | Logs mais detalhados do Loader. |
| operação não interativa | `-f` | Runner sempre usa force nos comandos destrutivos/interativos. |

## Comando `doctor`

Runner:

```bash
npm run cli -- doctor
```

Loader gerado:

```bash
cnpj-db-loader doctor --input /data/federal-revenue --db-url "***"
```

`--db-url` só é enviado se `POSTGRES_URL` ou `postgresUrl` estiver configurado.

## Comando de check

```bash
cnpj-db-loader federal-revenue check [reference] [--current] [--base-url <url>] [--share-token <token>]
```

Exemplos gerados:

```bash
cnpj-db-loader federal-revenue check
```

```bash
cnpj-db-loader federal-revenue check --current
```

```bash
cnpj-db-loader federal-revenue check 2026-05
```

## Comando `full_sync`

Configuração:

```bash
npm run cli -- config set pipelineMode full_sync
```

Exemplo gerado:

```bash
cnpj-db-loader federal-revenue sync \
  --output /data/federal-revenue \
  --retries 3 \
  --db-url "***" \
  --load-batch-size 500 \
  --materialize-batch-size 50000 \
  -f
```

Com referência explícita:

```bash
cnpj-db-loader federal-revenue sync 2026-05 \
  --output /data/federal-revenue \
  --retries 3 \
  --db-url "***" \
  -f
```

Com `current`:

```bash
cnpj-db-loader federal-revenue sync --current \
  --output /data/federal-revenue \
  --retries 3 \
  --db-url "***" \
  -f
```

## Pipeline expandido

Para `download_extract_validate_sanitize`, o Runner monta uma sequência:

```bash
cnpj-db-loader federal-revenue download 2026-05 --output /data/federal-revenue --retries 3 -f
cnpj-db-loader extract /data/federal-revenue/2026-05 --output /data/federal-revenue/2026-05/extracted
cnpj-db-loader validate /data/federal-revenue/2026-05/extracted
cnpj-db-loader sanitize /data/federal-revenue/2026-05/extracted --output /data/federal-revenue/2026-05/sanitized -f
```

## Importação a partir de pasta existente

```bash
npm run cli -- config set pipelineMode full_import
npm run cli -- config set import.inputDir /data/federal-revenue/2026-05/sanitized
npm run cli -- once
```

Loader gerado:

```bash
cnpj-db-loader import /data/federal-revenue/2026-05/sanitized --db-url "***" -f
```

## Materialização a partir de plano existente

```bash
npm run cli -- config set pipelineMode materialize_only
npm run cli -- config set import.inputDir /data/federal-revenue/2026-05/sanitized
npm run cli -- once
```

Loader gerado:

```bash
cnpj-db-loader import materialize /data/federal-revenue/2026-05/sanitized --db-url "***" -f
```

## Saída do Loader

Por padrão, o Runner captura `stdout` e `stderr`, mas não repassa linha por linha aos logs.

Para encaminhar saída do Loader como logs `debug`:

```bash
npm run cli -- config set loader.forwardOutput true
```

## Timeout por comando

Por padrão não há timeout:

```bash
npm run cli -- config set loader.commandTimeoutMs 0
```

Exemplo com timeout de 30 minutos por comando:

```bash
npm run cli -- config set loader.commandTimeoutMs 1800000
```

Quando ocorre timeout, o Runner registra `exitCode=124`.
