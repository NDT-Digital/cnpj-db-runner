# Eventos, logs e webhooks

## Eventos principais

| Evento                     | Quando acontece                                                    |
| -------------------------- | ------------------------------------------------------------------ |
| `runner_started`           | Processo iniciado.                                                 |
| `runner_stopped`           | Processo finalizado por sinal.                                     |
| `schedule_registered`      | Schedule registrado.                                               |
| `scheduled_check_started`  | Job agendado iniciado.                                             |
| `scheduled_check_finished` | Job agendado finalizado.                                           |
| `loader_command_started`   | Comando do Loader iniciado.                                        |
| `loader_command_finished`  | Comando do Loader terminou com exit code `0`.                      |
| `loader_command_failed`    | Comando do Loader terminou com exit code diferente de `0`.         |
| `new_reference_found`      | Referência detectada é diferente da última processada com sucesso. |
| `no_new_reference`         | Referência detectada já foi processada.                            |
| `pipeline_started`         | Pipeline configurado iniciado.                                     |
| `pipeline_finished`        | Pipeline concluído com sucesso.                                    |
| `pipeline_failed`          | Pipeline falhou.                                                   |
| `webhook_sent`             | Webhook enviado.                                                   |
| `webhook_failed`           | Webhook falhou.                                                    |

## Payload de webhook

```json
{
  "timestamp": "2026-05-22T18:20:00.000Z",
  "service": "cnpj-db-runner",
  "event": "pipeline_finished",
  "jobId": "job_20260522_180100",
  "runId": "run_20260522_180100_abc123",
  "reference": "2026-05",
  "pipelineMode": "full_sync",
  "status": "success",
  "message": "Pipeline do CNPJ DB Loader concluído com sucesso.",
  "details": {
    "durationMs": 30000
  }
}
```

## Assinatura

Quando `WEBHOOK_SECRET` estiver no `.env` ou `webhookSecret` estiver no `secrets.json`, o corpo JSON é assinado com HMAC SHA-256.

Header enviado:

```txt
x-runner-signature: sha256=<digest>
```

## Segurança

O Runner não envia:

- senha de banco;
- `POSTGRES_URL` em texto puro;
- `WEBHOOK_SECRET`;
- `FEDERAL_REVENUE_SHARE_TOKEN`;
- variáveis de ambiente completas.
