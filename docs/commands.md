# Comandos da CLI

A CLI do Runner pode ser executada de quatro formas.

## Formas de execução

Durante desenvolvimento:

```bash
npm run cli -- <command>
```

Atalhos npm:

```bash
npm run once
npm run doctor
npm run print-config
```

Após build:

```bash
node dist/index.js <command>
```

Como binário instalado:

```bash
cnpj-db-runner <command>
cdr <command>
```

No Docker:

```bash
docker compose run --rm cnpj-db-runner <command>
```

Sem argumentos, o Runner executa `schedule`.

```bash
npm run cli
```

## Resumo dos comandos

| Comando | Flags | O que faz | Exemplo |
| --- | --- | --- | --- |
| `schedule` | nenhuma | Inicia execução contínua com cron. | `npm run cli -- schedule` |
| `once` | nenhuma | Executa uma rodada manual e encerra. | `npm run cli -- once` |
| `doctor` | nenhuma | Chama `cnpj-db-loader doctor` com a configuração atual. | `npm run cli -- doctor` |
| `print-config` | nenhuma | Mostra a configuração final com segredos mascarados. | `npm run cli -- print-config` |
| `init` | `-f`, `--force` | Cria `config.json` e `secrets.json`. | `npm run cli -- init` |
| `config init` | `-f`, `--force` | Cria apenas `config.json`. | `npm run cli -- config init` |
| `config path` | nenhuma | Mostra caminho do `config.json`. | `npm run cli -- config path` |
| `config show` | nenhuma | Mostra `config.json` mesclado com defaults. | `npm run cli -- config show` |
| `config keys` | nenhuma | Lista chaves aceitas em `config.json`. | `npm run cli -- config keys` |
| `config set <key> <value>` | nenhuma | Define uma chave operacional. | `npm run cli -- config set pipelineMode full_sync` |
| `config unset <key>` | nenhuma | Remove chave operacional e volta ao default. | `npm run cli -- config unset dryRun` |
| `secrets init` | `-f`, `--force` | Cria apenas `secrets.json`. | `npm run cli -- secrets init` |
| `secrets path` | nenhuma | Mostra caminho do `secrets.json`. | `npm run cli -- secrets path` |
| `secrets show` | nenhuma | Mostra segredos mascarados. | `npm run cli -- secrets show` |
| `secrets keys` | nenhuma | Lista chaves aceitas em `secrets.json`. | `npm run cli -- secrets keys` |
| `secrets set <key> <value>` | nenhuma | Define um segredo. | `npm run cli -- secrets set postgresUrl "postgres://..."` |
| `secrets unset <key>` | nenhuma | Remove um segredo. | `npm run cli -- secrets unset webhookSecret` |

## `schedule`

Inicia o Runner em modo contínuo.

```bash
npm run cli -- schedule
```

Comportamento:

1. carrega configuração;
2. registra log `runner_started`;
3. se `runOnStart=true`, executa uma rodada imediatamente;
4. registra cron com `node-cron`;
5. permanece ativo até `SIGINT` ou `SIGTERM`.

Configurações relacionadas:

| Chave | Descrição |
| --- | --- |
| `schedule.enabled` | Habilita/desabilita cron. |
| `schedule.cron` | Expressão cron. |
| `schedule.runOnStart` | Executa uma rodada ao iniciar o processo. |
| `timezone` | Timezone usado pelo cron. |

Exemplo:

```bash
npm run cli -- config set schedule.cron "0 3,9,15,21 * * *"
npm run cli -- config set timezone "America/Sao_Paulo"
npm run cli -- schedule
```

## `once`

Executa uma única rodada do Runner.

```bash
npm run cli -- once
```

Uso recomendado:

- teste local;
- execução manual;
- validação depois de alterar configuração;
- execução pontual fora da agenda.

## `doctor`

Executa o `doctor` do CNPJ DB Loader usando a configuração resolvida pelo Runner.

```bash
npm run cli -- doctor
```

Comando do Loader gerado:

```bash
cnpj-db-loader doctor --input <federalRevenue.outputDir> --db-url <POSTGRES_URL>
```

Se `POSTGRES_URL` não estiver configurado, o Runner não envia `--db-url`.

## `print-config`

Mostra a configuração final.

```bash
npm run cli -- print-config
```

Use para verificar:

- qual `config.json` está sendo usado;
- qual `secrets.json` está sendo usado;
- qual `pipelineMode` está ativo;
- se a URL do banco foi carregada;
- quais valores vieram de env/config/secrets.

Dados sensíveis são mascarados.

## `init`

Cria `config.json` e `secrets.json`.

```bash
npm run cli -- init
```

Flags:

| Flag | Descrição |
| --- | --- |
| `-f`, `--force` | Sobrescreve arquivos existentes. |

Exemplo forçando recriação:

```bash
npm run cli -- init --force
```

## `config set`

Altera uma configuração operacional persistida.

```bash
npm run cli -- config set <key> <value>
```

Exemplos:

```bash
npm run cli -- config set pipelineMode full_sync
npm run cli -- config set syncStrategy on_new_reference
npm run cli -- config set dryRun true
npm run cli -- config set schedule.cron "0 3 * * *"
npm run cli -- config set federalRevenue.referenceMode explicit
npm run cli -- config set federalRevenue.reference 2026-05
npm run cli -- config set import.dataset companies
```

Tipos aceitos:

| Tipo | Entrada aceita |
| --- | --- |
| `string` | texto não vazio |
| `optionalString` | texto ou string vazia para limpar |
| `boolean` | `true`, `false`, `1`, `0`, `yes`, `no`, `sim`, `não` |
| `integer` | número inteiro |

## `config unset`

Remove uma chave do `config.json` para voltar ao valor padrão.

```bash
npm run cli -- config unset <key>
```

Exemplos:

```bash
npm run cli -- config unset import.dataset
npm run cli -- config unset federalRevenue.reference
```

## `secrets set`

Altera um segredo persistido em `secrets.json`.

```bash
npm run cli -- secrets set <key> <value>
```

Chaves aceitas:

| Chave | Uso |
| --- | --- |
| `postgresUrl` | URL do PostgreSQL enviada ao Loader via `--db-url`. |
| `webhookUrl` | URL que receberá webhooks. |
| `webhookSecret` | Chave usada para assinar payloads de webhook. |
| `federalRevenueShareToken` | Token de compartilhamento da Receita Federal, se necessário. |

Exemplos:

```bash
npm run cli -- secrets set postgresUrl "postgres://postgres:postgres@localhost:5432/cnpj"
npm run cli -- secrets set webhookUrl "https://api.exemplo.com/webhooks/cnpj-db-runner"
npm run cli -- secrets set webhookSecret "uma-chave-grande"
```

## Comandos úteis no Docker

```bash
docker compose run --rm cnpj-db-runner init
docker compose run --rm cnpj-db-runner print-config
docker compose run --rm cnpj-db-runner config set pipelineMode full_sync
docker compose run --rm cnpj-db-runner secrets set postgresUrl "postgres://postgres:postgres@postgres:5432/cnpj"
docker compose run --rm cnpj-db-runner once
```
