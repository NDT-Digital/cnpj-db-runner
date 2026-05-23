# Módulos internos

Visão técnica dos principais módulos do projeto.

## Estrutura

```txt
src/
  config/
  loader/
  logging/
  runner/
  scheduler/
  utils/
  index.ts
```

## Tabela de módulos

| Módulo | Arquivos principais | Responsabilidade |
| --- | --- | --- |
| CLI | `src/index.ts` | Define comandos `schedule`, `once`, `doctor`, `config`, `secrets`. |
| Configuração | `src/config/*` | Resolve paths, lê config/secrets/env, valida com Zod. |
| Loader | `src/loader/*` | Monta e executa comandos do `cnpj-db-loader`. |
| Logging | `src/logging/logger.ts` | Emite logs JSON estruturados. |
| Runner | `src/runner/pipeline-runner.ts` | Orquestra check, decisão de execução, pipeline, estado e webhooks. |
| Estado | `src/runner/state-store.ts` | Lê/escreve `state.json`. |
| Webhook | `src/runner/webhook.ts` | Envia POST e assina payloads com HMAC. |
| Scheduler | `src/scheduler/*` | Valida cron e agenda execuções com `node-cron`. |
| Utils | `src/utils/*` | IDs, mascaramento de secrets e argumentos. |
| Tests | `src/tests/*` | Testes de montagem de comando e cron. |

## `src/index.ts`

Responsável por:

- criar o programa Commander;
- registrar comandos da CLI;
- aplicar comportamento padrão `schedule` quando nenhum comando é informado;
- capturar erros fatais;
- iniciar `PipelineRunner` e `RunnerScheduler`.

Comandos definidos:

```txt
schedule
once
doctor
print-config
init
config init/path/show/keys/set/unset
secrets init/path/show/keys/set/unset
```

## `src/config`

Arquivos:

| Arquivo | Papel |
| --- | --- |
| `files.ts` | Resolve diretórios, cria/lê/escreve `config.json` e `secrets.json`. |
| `env.ts` | Mescla config/secrets/env e cria `RunnerConfig`. |
| `schema.ts` | Schemas Zod e validações. |
| `types.ts` | Tipos TypeScript da configuração. |

Principais decisões:

- `config.json` recebe configuração operacional;
- `secrets.json` recebe segredos opcionais;
- env tem prioridade;
- Zod valida valores antes da execução.

## `src/loader`

Arquivos:

| Arquivo | Papel |
| --- | --- |
| `build-loader-command.ts` | Converte `RunnerConfig` em comandos do Loader. |
| `execute-loader-command.ts` | Executa comandos com `execa`. |
| `reference-parser.ts` | Extrai referência `YYYY-MM` da saída do Loader. |
| `types.ts` | Tipos de plano/resultado de comando. |

Responsabilidades:

- montar argumentos previsíveis;
- mascarar dados sensíveis nos logs;
- capturar `stdout`, `stderr`, `exitCode`, duração e timeout;
- suportar dry-run;
- garantir que `node_modules/.bin` entre no `PATH` local.

## `src/runner/pipeline-runner.ts`

Responsável pelo fluxo principal:

1. impedir execução concorrente;
2. gerar `jobId` e `runId`;
3. executar check, quando configurado;
4. comparar referência com `state.json`;
5. decidir pular ou executar pipeline;
6. executar comandos em sequência;
7. atualizar estado em sucesso;
8. enviar webhooks;
9. registrar falhas.

## `src/scheduler`

Usa `node-cron` para agenda.

Configurações relacionadas:

| Chave | Uso |
| --- | --- |
| `schedule.enabled` | Habilita/desabilita cron. |
| `schedule.cron` | Expressão cron. |
| `timezone` | Timezone do cron. |

O Scheduler usa `noOverlap: true`, mas o Runner também possui trava interna em memória para evitar job simultâneo.

## `src/runner/state-store.ts`

Arquivo gerenciado:

```txt
<stateDir>/state.json
```

Formato:

```json
{
  "version": 1,
  "lastCheckedReference": "2026-05",
  "lastCheckedAt": "2026-05-23T18:30:00.000Z",
  "lastSuccessfulReference": "2026-05",
  "lastSuccessfulPipelineAt": "2026-05-23T19:20:00.000Z",
  "lastRunId": "run_20260523_183000_abcd12"
}
```

## `src/runner/webhook.ts`

Responsável por:

- montar payload;
- enviar `POST` com `fetch`;
- aplicar timeout com `AbortController`;
- assinar com HMAC SHA-256 quando há secret;
- registrar `webhook_sent` ou `webhook_failed`.

## Dependências principais

| Dependência | Uso |
| --- | --- |
| `commander` | CLI. |
| `dotenv` | Carregamento de `.env`. |
| `execa` | Execução do Loader. |
| `node-cron` | Agenda. |
| `zod` | Validação de configuração. |
| `@danielarndt0/cnpj-db-loader` | CLI executada pelo Runner. |
