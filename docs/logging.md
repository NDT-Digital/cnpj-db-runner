# Logs

O Runner suporta dois formatos de log:

| Formato  | Uso recomendado                              |
| -------- | -------------------------------------------- |
| `json`   | Docker, Loki, Grafana, coletores e produção. |
| `pretty` | Terminal local e troubleshooting manual.     |

## Configuração padrão

```bash
npm run cli -- config set output.logFormat json
npm run cli -- config set output.logFormat pretty
```

Também é possível usar variável de ambiente:

```env
LOG_FORMAT=json
# ou
LOG_FORMAT=pretty
```

## Override por comando

```bash
npm run cli -- once --log-format pretty
npm run cli -- schedule --log-format json
npm run cli -- doctor --log-format pretty
```

O override por flag não altera o `config.json`.

## Exemplo JSON

```json
{
  "timestamp": "2026-05-23T21:50:14.487Z",
  "level": "info",
  "service": "cnpj-db-runner",
  "event": "runner_started",
  "command": "once",
  "pipelineMode": "check_only",
  "message": "CNPJ DB Runner iniciado."
}
```

## Exemplo pretty

No terminal, as tags são coloridas por ANSI quando há TTY disponível.

```txt
21:50:14 [INFO] [runner_started] CNPJ DB Runner iniciado. command=once pipelineMode=check_only
21:50:14 [INFO] [scheduled_check_started] Verificação agendada iniciada. jobId=job_20260523_215014 pipelineMode=check_only
21:50:14 [INFO] [loader_command_started] Comando do CNPJ DB Loader iniciado. command=cnpj-db-loader args=["federal-revenue","check"]
21:50:15 [OK] [loader_command_finished] Comando do CNPJ DB Loader concluído com sucesso. exitCode=0 durationMs=968
21:50:15 [OK] [scheduled_check_finished] Verificação agendada finalizada. reference=2026-05 durationMs=973
```

Cores usadas:

| Tag                   | Cor      |
| --------------------- | -------- |
| `[INFO]`              | ciano    |
| `[OK]`                | verde    |
| `[WARN]`              | amarelo  |
| `[ERROR]`             | vermelho |
| `[FATAL]`             | magenta  |
| `[DEBUG]` / `[TRACE]` | cinza    |

## Desabilitar cores

Use a variável padrão:

```bash
NO_COLOR=1 npm run cli -- once --log-format pretty
```
