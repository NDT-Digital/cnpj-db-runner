# Comandos da CLI

Durante desenvolvimento, use:

```bash
npm run cli -- <command>
```

Após build ou instalação global, use:

```bash
cnpj-db-runner <command>
# ou
cdr <command>
```

## Resumo dos comandos

| Comando                     | Descrição                                                |
| --------------------------- | -------------------------------------------------------- |
| `version` / `v`             | Mostra a versão atual do CNPJ DB Runner.                 |
| `--version` / `-v`          | Mostra a versão atual do CNPJ DB Runner.                 |
| `init`                      | Cria `config.json` e `secrets.json`.                     |
| `schedule`                  | Inicia o Runner contínuo com cron configurado.           |
| `once`                      | Executa uma rodada manual e encerra.                     |
| `doctor`                    | Executa diagnóstico do ambiente/Loader.                  |
| `print-config`              | Mostra a configuração final com segredos mascarados.     |
| `config init`               | Cria somente `config.json`.                              |
| `config path`               | Mostra o caminho do `config.json`.                       |
| `config show`               | Mostra a configuração operacional mesclada com defaults. |
| `config keys`               | Lista chaves configuráveis.                              |
| `config set <key> <value>`  | Persiste uma configuração operacional.                   |
| `config unset <key>`        | Remove uma configuração e volta ao default.              |
| `secrets init`              | Cria somente `secrets.json`.                             |
| `secrets path`              | Mostra o caminho do `secrets.json`.                      |
| `secrets show`              | Mostra segredos com valores mascarados.                  |
| `secrets keys`              | Lista chaves de segredo aceitas.                         |
| `secrets set <key> <value>` | Persiste um segredo.                                     |
| `secrets unset <key>`       | Remove um segredo.                                       |

## `version`

Mostra a versão atual do CNPJ DB Runner, refletindo a versão definida no `package.json`.

```bash
npm run cli -- version
npm run cli -- v
npm run cli -- --version
npm run cli -- -v
```

Após build ou instalação global:

```bash
cnpj-db-runner --version
cdr --version
```

## `once`

Executa a pipeline ativa uma vez e encerra.

```bash
npm run cli -- once
```

Flags:

| Flag                         | Valores           | Descrição                                           |
| ---------------------------- | ----------------- | --------------------------------------------------- |
| `--log-format <format>`      | `json`, `pretty`  | Sobrescreve o formato de log apenas nesta execução. |
| `-p, --pipeline-mode <mode>` | modos de pipeline | Sobrescreve o `pipelineMode` apenas nesta execução. |

Exemplos:

```bash
npm run cli -- once --log-format pretty
npm run cli -- once --pipeline-mode check_only
npm run cli -- once --pipeline-mode full_sync --log-format json
```

## `schedule`

Executa o Runner continuamente, respeitando o cron configurado.

```bash
npm run cli -- schedule
```

Flags:

| Flag                    | Valores          | Descrição                                                       |
| ----------------------- | ---------------- | --------------------------------------------------------------- |
| `--log-format <format>` | `json`, `pretty` | Sobrescreve o formato de log enquanto o processo estiver ativo. |

Exemplo:

```bash
npm run cli -- schedule --log-format pretty
```

## `doctor`

Executa diagnóstico usando a configuração atual.

```bash
npm run cli -- doctor
```

Flags:

| Flag                    | Valores          | Descrição                                           |
| ----------------------- | ---------------- | --------------------------------------------------- |
| `--log-format <format>` | `json`, `pretty` | Sobrescreve o formato de log apenas nesta execução. |

## `config set`

Persiste configuração operacional no `config.json`.

```bash
npm run cli -- config set output.logFormat pretty
npm run cli -- config set pipelineMode full_sync
npm run cli -- config set schedule.cron "0 3,9,15,21 * * *"
```

Chaves úteis:

| Chave                          | Valores comuns                  | Descrição                                              |
| ------------------------------ | ------------------------------- | ------------------------------------------------------ |
| `pipelineMode`                 | `check_only`, `full_sync`       | Pipeline padrão.                                       |
| `syncStrategy`                 | `on_new_reference`, `always`    | Decide se repete pipeline em referência já processada. |
| `output.logFormat`             | `json`, `pretty`                | Formato padrão dos logs.                               |
| `schedule.enabled`             | `true`, `false`                 | Liga/desliga agendamento.                              |
| `schedule.cron`                | cron                            | Agenda de execução.                                    |
| `schedule.runOnStart`          | `true`, `false`                 | Executa uma rodada ao iniciar o serviço.               |
| `federalRevenue.referenceMode` | `latest`, `current`, `explicit` | Estratégia de referência.                              |
| `federalRevenue.reference`     | `YYYY-MM`                       | Referência fixa quando modo é `explicit`.              |
| `federalRevenue.outputDir`     | caminho                         | Diretório de dados da Receita.                         |
| `loader.forwardOutput`         | `true`, `false`                 | Encaminha saída do Loader para logs do Runner.         |

Liste todas:

```bash
npm run cli -- config keys
```

## `secrets set`

Persiste segredos em `secrets.json`.

```bash
npm run cli -- secrets set postgresUrl "postgres://postgres:postgres@localhost:5432/cnpj"
npm run cli -- secrets set webhookUrl "https://api.exemplo.com/webhooks/cnpj-db-runner"
npm run cli -- secrets set webhookSecret "uma-chave-secreta"
```

Chaves aceitas:

| Chave                      | Descrição                                              |
| -------------------------- | ------------------------------------------------------ |
| `postgresUrl`              | URL PostgreSQL passada ao Loader.                      |
| `webhookUrl`               | URL que recebe eventos do Runner.                      |
| `webhookSecret`            | Secret compartilhado para assinar webhooks.            |
| `federalRevenueShareToken` | Token opcional de compartilhamento da Receita Federal. |
