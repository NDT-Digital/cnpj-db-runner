# Fluxos recomendados

Este documento resume fluxos práticos para desenvolvimento, teste e operação.

## Fluxo 1 — desenvolvimento local

```bash
npm install
npm run loader:version
npm run check
npm run cli -- init
npm run cli -- print-config
```

Rodar doctor:

```bash
npm run cli -- doctor
```

Rodar uma execução manual:

```bash
npm run cli -- once
```

## Fluxo 2 — testar comandos sem executar Loader

```bash
npm run cli -- config set dryRun true
npm run cli -- once
npm run cli -- config set dryRun false
```

Esse fluxo valida montagem de comando, logs e configuração sem executar o Loader.

## Fluxo 3 — primeira execução completa

```bash
npm run cli -- init
npm run cli -- secrets set postgresUrl "postgres://postgres:postgres@localhost:5432/cnpj"
npm run cli -- config set pipelineMode full_sync
npm run cli -- config set syncStrategy on_new_reference
npm run cli -- once
```

## Fluxo 4 — executar sempre, mesmo sem referência nova

```bash
npm run cli -- config set syncStrategy always
npm run cli -- once
```

Use com cuidado, porque pode repetir trabalho já feito.

## Fluxo 5 — sincronizar referência explícita

```bash
npm run cli -- config set federalRevenue.referenceMode explicit
npm run cli -- config set federalRevenue.reference 2026-05
npm run cli -- config set pipelineMode full_sync
npm run cli -- once
```

Depois, para voltar ao modo automático:

```bash
npm run cli -- config set federalRevenue.referenceMode latest
npm run cli -- config unset federalRevenue.reference
```

## Fluxo 6 — preparar dados sem importar

```bash
npm run cli -- config set pipelineMode download_extract_validate_sanitize
npm run cli -- config set federalRevenue.referenceMode explicit
npm run cli -- config set federalRevenue.reference 2026-05
npm run cli -- once
```

Resultado esperado:

```txt
/data/federal-revenue/2026-05/sanitized
```

## Fluxo 7 — importar pasta já sanitizada

```bash
npm run cli -- config set pipelineMode full_import
npm run cli -- config set import.inputDir /data/federal-revenue/2026-05/sanitized
npm run cli -- once
```

## Fluxo 8 — Docker local

Crie `.env.docker`:

```env
NODE_ENV=production
LOG_LEVEL=info
LOADER_BIN=cnpj-db-loader
POSTGRES_URL=postgres://postgres:postgres@postgres:5432/cnpj
WEBHOOK_URL=
WEBHOOK_SECRET=
FEDERAL_REVENUE_SHARE_TOKEN=
```

Suba:

```bash
docker compose up -d --build
```

Inicialize configuração no volume:

```bash
docker compose run --rm cnpj-db-runner init
```

Execute manualmente:

```bash
docker compose run --rm cnpj-db-runner once
```

Logs:

```bash
docker compose logs -f cnpj-db-runner
```

## Fluxo 9 — produção agendada

Configuração recomendada:

```bash
cnpj-db-runner config set pipelineMode full_sync
cnpj-db-runner config set syncStrategy on_new_reference
cnpj-db-runner config set schedule.enabled true
cnpj-db-runner config set schedule.cron "0 3,9,15,21 * * *"
cnpj-db-runner config set timezone "America/Sao_Paulo"
```

Rodar:

```bash
cnpj-db-runner schedule
```

No Docker, o `command: ["schedule"]` já faz isso.

## Fluxo 10 — habilitar webhook

```bash
npm run cli -- config set webhook.enabled true
npm run cli -- secrets set webhookUrl "https://api.exemplo.com/internal/webhooks/cnpj-db-runner"
npm run cli -- secrets set webhookSecret "uma-chave-secreta"
npm run cli -- once
```

## Checklist antes de produção

- `npm run check` passa localmente.
- `npm run loader:version` mostra versão esperada do Loader.
- `POSTGRES_URL` aponta para o banco correto.
- `print-config` mostra valores esperados.
- `dryRun=false`.
- Volume `/home/runner/.cnpj-db-runner` está persistido no Docker.
- Volume `/data/federal-revenue` está persistido no Docker.
- Webhook está desativado ou configurado com secret.
