# Módulos internos

| Módulo                                 | Responsabilidade                                      |
| -------------------------------------- | ----------------------------------------------------- |
| `src/index.ts`                         | Entrada da CLI e registro de comandos.                |
| `src/config/env.ts`                    | Carrega configuração final combinando arquivos e env. |
| `src/config/files.ts`                  | Lê, cria e altera `config.json` e `secrets.json`.     |
| `src/config/schema.ts`                 | Valida configuração com Zod.                          |
| `src/logging/logger.ts`                | Emite logs `json` ou `pretty`.                        |
| `src/loader/build-loader-command.ts`   | Monta comandos do `cnpj-db-loader`.                   |
| `src/loader/execute-loader-command.ts` | Executa comandos com Execa e captura resultado.       |
| `src/loader/reference-parser.ts`       | Extrai referência `YYYY-MM` da saída do Loader.       |
| `src/runner/pipeline-runner.ts`        | Orquestra check, pipeline, state e webhooks.          |
| `src/runner/state-store.ts`            | Persiste estado local do Runner.                      |
| `src/runner/webhook.ts`                | Envia webhooks e assina payload.                      |
| `src/scheduler/scheduler.ts`           | Agenda execuções com node-cron.                       |
| `src/utils/mask.ts`                    | Mascara secrets, URLs e argumentos sensíveis.         |

## Fluxo principal

```txt
CLI / schedule / once
  -> loadConfig
  -> createLogger
  -> PipelineRunner.run
  -> buildLoaderCommand
  -> executeLoaderCommand
  -> StateStore update
  -> sendWebhook opcional
```
