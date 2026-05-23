# Fluxos recomendados

## Desenvolvimento local

```bash
npm install
npm run cli -- init
npm run cli -- config set output.logFormat pretty
npm run cli -- config set pipelineMode check_only
npm run cli -- once
```

## Testar pipeline completa localmente

```bash
npm run cli -- secrets set postgresUrl "postgres://postgres:postgres@localhost:5432/cnpj"
npm run cli -- once --pipeline-mode full_sync --log-format pretty
```

## Produção com Docker

```bash
docker compose up -d --build
docker compose run --rm cnpj-db-runner init
docker compose logs -f cnpj-db-runner
```

Configuração recomendada:

```bash
docker compose run --rm cnpj-db-runner config set output.logFormat json
docker compose run --rm cnpj-db-runner config set pipelineMode full_sync
docker compose run --rm cnpj-db-runner config set syncStrategy on_new_reference
```

## Execução pontual sem mudar configuração

```bash
npm run cli -- once --pipeline-mode check_only --log-format pretty
```

## Diagnóstico

```bash
npm run cli -- print-config
npm run cli -- doctor --log-format pretty
npm run loader:doctor
```
