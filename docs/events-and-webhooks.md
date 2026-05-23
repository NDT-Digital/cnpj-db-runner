# Eventos, logs e webhooks

O Runner registra logs em JSON por linha no `stdout` e pode enviar webhooks HTTP para outro sistema.

## Logs estruturados

Exemplo:

```json
{
  "timestamp": "2026-05-23T18:30:00.000Z",
  "level": "info",
  "service": "cnpj-db-runner",
  "event": "pipeline_started",
  "jobId": "job_20260523_183000",
  "runId": "run_20260523_183000_abcd12",
  "pipelineMode": "full_sync",
  "message": "Pipeline iniciado."
}
```

Campos comuns:

| Campo | Descrição |
| --- | --- |
| `timestamp` | Data/hora ISO. |
| `level` | `trace`, `debug`, `info`, `warning`, `error`, `fatal`. |
| `service` | Nome do serviço. |
| `event` | Evento técnico. |
| `jobId` | ID agrupador do job. |
| `runId` | ID único da execução. |
| `reference` | Referência `YYYY-MM`, quando resolvida. |
| `pipelineMode` | Modo de pipeline ativo. |
| `message` | Mensagem legível em português. |

## Eventos principais

| Evento | Quando acontece |
| --- | --- |
| `runner_started` | Processo iniciou. |
| `runner_stopped` | Processo recebeu sinal e finalizou. |
| `schedule_registered` | Cron foi registrado. |
| `schedule_disabled` | Agenda está desabilitada. |
| `scheduled_check_started` | Uma rodada foi iniciada. |
| `scheduled_check_finished` | Check finalizado no modo `check_only`. |
| `job_skipped_already_running` | Novo disparo ignorado porque já existe job em execução. |
| `loader_command_started` | Comando do Loader iniciou. |
| `loader_command_finished` | Comando do Loader terminou com sucesso. |
| `loader_command_failed` | Comando do Loader falhou. |
| `reference_not_detected` | Runner não conseguiu extrair referência da saída do Loader. |
| `new_reference_found` | Referência nova ou ainda não processada com sucesso. |
| `no_new_reference` | Referência já processada e pipeline pulado. |
| `pipeline_started` | Pipeline começou. |
| `pipeline_finished` | Pipeline terminou com sucesso. |
| `pipeline_failed` | Pipeline falhou. |
| `webhook_sent` | Webhook enviado. |
| `webhook_failed` | Envio de webhook falhou. |
| `runner_fatal_error` | Erro fatal não tratado. |

## Webhook

Ativar:

```bash
npm run cli -- config set webhook.enabled true
npm run cli -- secrets set webhookUrl "https://api.exemplo.com/internal/webhooks/cnpj-db-runner"
npm run cli -- secrets set webhookSecret "uma-chave-secreta"
```

Variáveis equivalentes:

```env
WEBHOOK_URL=https://api.exemplo.com/internal/webhooks/cnpj-db-runner
WEBHOOK_SECRET=uma-chave-secreta
```

## Eventos enviados por webhook

| Evento | Status |
| --- | --- |
| `no_new_reference` | `skipped` |
| `new_reference_found` | `success` |
| `pipeline_finished` | `success` |
| `loader_command_failed` | `failure` |
| `pipeline_failed` | `failure` |

## Payload

```json
{
  "timestamp": "2026-05-23T18:30:00.000Z",
  "service": "cnpj-db-runner",
  "event": "pipeline_finished",
  "jobId": "job_20260523_183000",
  "runId": "run_20260523_183000_abcd12",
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

## Headers enviados

| Header | Descrição |
| --- | --- |
| `content-type: application/json` | Payload JSON. |
| `user-agent: cnpj-db-runner` | Identificação do emissor. |
| `x-runner-event` | Nome do evento. |
| `x-runner-signature` | Assinatura HMAC, se `webhookSecret` estiver configurado. |

## Assinatura HMAC

Quando `webhookSecret` existe, o Runner assina o corpo JSON com HMAC SHA-256:

```txt
x-runner-signature: sha256=<digest>
```

O receptor deve:

1. receber o corpo bruto da requisição;
2. calcular HMAC SHA-256 usando o mesmo secret;
3. comparar com `x-runner-signature`;
4. rejeitar se a assinatura não bater.

O secret não criptografa o conteúdo. Ele valida origem e integridade.

## Contrato esperado do receptor

O sistema receptor deve expor uma rota HTTP `POST`.

Exemplo conceitual:

```ts
app.post('/internal/webhooks/cnpj-db-runner', async (request, reply) => {
  // 1. validar assinatura
  // 2. validar payload
  // 3. processar evento
  return reply.status(204).send();
});
```

Respostas `2xx` são tratadas como sucesso. Qualquer resposta fora de `2xx` gera log `webhook_failed`.

## Segurança

- Use HTTPS.
- Não exponha `WEBHOOK_SECRET` no frontend.
- Não registre secrets em logs.
- Valide assinatura no receptor.
- Trate `runId` como idempotência se o receptor puder receber eventos repetidos.
