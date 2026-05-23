# Eventos e webhooks

## Eventos principais

| Evento                     | Quando acontece                                      |
| -------------------------- | ---------------------------------------------------- |
| `runner_started`           | Processo iniciado.                                   |
| `runner_stopped`           | Processo finalizado por sinal.                       |
| `schedule_registered`      | Cron registrado.                                     |
| `scheduled_check_started`  | Rodada iniciada.                                     |
| `scheduled_check_finished` | Rodada de check finalizada.                          |
| `loader_command_started`   | Comando do Loader iniciado.                          |
| `loader_command_finished`  | Comando do Loader terminou com exit code `0`.        |
| `loader_command_failed`    | Comando do Loader terminou com falha.                |
| `new_reference_found`      | Referência nova ou ainda não processada com sucesso. |
| `no_new_reference`         | Referência já processada com sucesso.                |
| `pipeline_started`         | Pipeline configurada iniciada.                       |
| `pipeline_finished`        | Pipeline concluída com sucesso.                      |
| `pipeline_failed`          | Pipeline falhou.                                     |
| `webhook_sent`             | Webhook enviado.                                     |
| `webhook_failed`           | Webhook falhou.                                      |

## Configuração

```bash
npm run cli -- config set webhook.enabled true
npm run cli -- secrets set webhookUrl "https://api.exemplo.com/internal/webhooks/cnpj-db-runner"
npm run cli -- secrets set webhookSecret "uma-chave-secreta"
```

## Payload

```json
{
  "timestamp": "2026-05-23T21:50:15.462Z",
  "service": "cnpj-db-runner",
  "event": "pipeline_finished",
  "jobId": "job_20260523_215014",
  "runId": "run_20260523_215014_44f101",
  "reference": "2026-05",
  "pipelineMode": "full_sync",
  "status": "success",
  "message": "Pipeline do CNPJ DB Loader concluído com sucesso.",
  "details": {
    "durationMs": 1200000,
    "commandCount": 1
  }
}
```

## Assinatura

Quando `webhookSecret` está configurado, o Runner assina o corpo JSON com HMAC SHA-256.

Header:

```txt
x-runner-signature: sha256=<digest>
```

O sistema receptor deve calcular a assinatura com o mesmo secret e comparar com o header.

O secret não criptografa o conteúdo. Ele serve para validar origem e integridade do payload.
