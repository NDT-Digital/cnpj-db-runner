# Modos de pipeline

O `pipelineMode` define quais comandos do CNPJ DB Loader serão executados pelo Runner.

Configurar modo:

```bash
npm run cli -- config set pipelineMode full_sync
```

## Tabela de modos

| Mode | Comandos gerados | Quando usar |
| --- | --- | --- |
| `check_only` | `federal-revenue check` | Apenas consultar referência disponível. |
| `download_only` | `federal-revenue download` | Baixar ZIPs sem extrair/importar. |
| `download_extract` | `download` + `extract` | Baixar e preparar arquivos extraídos. |
| `download_extract_validate` | `download` + `extract` + `validate` | Baixar, extrair e validar estrutura. |
| `download_extract_validate_sanitize` | `download` + `extract` + `validate` + `sanitize` | Preparar dataset sanitizado sem importar. |
| `load_only` | `download` + `extract` + `validate` + `sanitize` + `import load` | Carregar staging/final sem materialização completa. |
| `materialize_only` | `import materialize` | Materializar a partir de pasta já preparada. |
| `full_import` | `import` | Importar a partir de pasta já sanitizada/preparada. |
| `full_sync` | `federal-revenue sync` | Fluxo completo. Recomendado para produção. |

## Modo recomendado para produção

```bash
npm run cli -- config set pipelineMode full_sync
```

Esse modo chama:

```bash
cnpj-db-loader federal-revenue sync --output /data/federal-revenue --retries 3 --db-url "***" -f
```

O Loader executa o fluxo completo:

```txt
check -> download -> extract -> validate -> sanitize -> import
```

## Estratégia de sincronização

A estratégia é definida por `syncStrategy`.

| Strategy | Comportamento |
| --- | --- |
| `on_new_reference` | Só executa pipeline se a referência detectada ainda não tiver sido processada com sucesso. |
| `always` | Executa pipeline em todo disparo, mesmo que a referência já tenha sido processada. |

Exemplos:

```bash
npm run cli -- config set syncStrategy on_new_reference
npm run cli -- config set syncStrategy always
```

## Resolução de referência

O Runner usa `federalRevenue.referenceMode`.

| Mode | Como vira argumento do Loader |
| --- | --- |
| `latest` | Não passa referência nem `--current`; o Loader usa a última publicada. |
| `current` | Passa `--current`. |
| `explicit` | Passa a referência configurada em `federalRevenue.reference`. |

Exemplos:

```bash
npm run cli -- config set federalRevenue.referenceMode latest
```

```bash
npm run cli -- config set federalRevenue.referenceMode current
```

```bash
npm run cli -- config set federalRevenue.referenceMode explicit
npm run cli -- config set federalRevenue.reference 2026-05
```

## `checkBeforePipeline`

Quando `checkBeforePipeline=true`, o Runner executa `federal-revenue check` antes do pipeline.

Isso permite:

- detectar a referência disponível;
- atualizar `lastCheckedReference` no estado;
- pular execução quando `syncStrategy=on_new_reference` e a referência já foi processada.

Configurar:

```bash
npm run cli -- config set checkBeforePipeline true
```

## Estado do Runner

O Runner mantém estado em:

```txt
~/.cnpj-db-runner/state.json
```

Campos principais:

| Campo | Descrição |
| --- | --- |
| `lastCheckedReference` | Última referência detectada no check. |
| `lastCheckedAt` | Data/hora do último check. |
| `lastSuccessfulReference` | Última referência processada com sucesso. |
| `lastSuccessfulPipelineAt` | Data/hora do último pipeline bem-sucedido. |
| `lastRunId` | ID da última execução bem-sucedida. |

Não edite manualmente em operação normal.

## Modos que exigem referência

Os modos abaixo precisam de uma referência resolvida para montar caminhos como `/data/federal-revenue/2026-05/extracted`:

- `download_extract`
- `download_extract_validate`
- `download_extract_validate_sanitize`
- `load_only`

Use uma destas abordagens:

```bash
npm run cli -- config set checkBeforePipeline true
```

ou:

```bash
npm run cli -- config set federalRevenue.referenceMode explicit
npm run cli -- config set federalRevenue.reference 2026-05
```

## `materialize_only` e `full_import`

Esses modos podem usar `import.inputDir`.

Exemplo:

```bash
npm run cli -- config set pipelineMode full_import
npm run cli -- config set import.inputDir /data/federal-revenue/2026-05/sanitized
npm run cli -- once
```

Materializar apenas:

```bash
npm run cli -- config set pipelineMode materialize_only
npm run cli -- config set import.inputDir /data/federal-revenue/2026-05/sanitized
npm run cli -- once
```

## Processar apenas um dataset

```bash
npm run cli -- config set import.dataset companies
npm run cli -- once
```

Para remover o filtro:

```bash
npm run cli -- config unset import.dataset
```
