# Começando com o CNPJ DB Runner

Este guia mostra o caminho mínimo para instalar, configurar e executar o Runner localmente ou via Docker.

## 1. Instalar dependências

```bash
npm install
```

Verifique se o Loader instalado como dependência está acessível:

```bash
npm run loader:version
```

## 2. Criar configuração inicial

```bash
npm run cli -- init
```

Arquivos criados:

| Arquivo | Função |
| --- | --- |
| `~/.cnpj-db-runner/config.json` | Configuração operacional. |
| `~/.cnpj-db-runner/secrets.json` | Segredos opcionais. |

O comando não sobrescreve arquivos existentes. Para recriar:

```bash
npm run cli -- init --force
```

## 3. Configurar PostgreSQL

Opção recomendada em ambiente local:

```bash
npm run cli -- secrets set postgresUrl "postgres://postgres:postgres@localhost:5432/cnpj"
```

Também pode usar `.env`:

```env
POSTGRES_URL=postgres://postgres:postgres@localhost:5432/cnpj
```

No Docker, normalmente o host é o nome do serviço do PostgreSQL:

```env
POSTGRES_URL=postgres://postgres:postgres@postgres:5432/cnpj
```

## 4. Verificar configuração final

```bash
npm run cli -- print-config
```

Esse comando mostra a configuração carregada depois da mesclagem entre padrões, arquivos e variáveis de ambiente. Segredos são mascarados.

## 5. Rodar o doctor

```bash
npm run cli -- doctor
```

O `doctor` do Runner chama o `cnpj-db-loader doctor` com os caminhos e URL de banco resolvidos pela configuração atual.

## 6. Testar sem executar comandos reais

Ative o dry-run:

```bash
npm run cli -- config set dryRun true
```

Execute uma rodada:

```bash
npm run cli -- once
```

Desative depois:

```bash
npm run cli -- config set dryRun false
```

## 7. Rodar uma execução manual

```bash
npm run cli -- once
```

Esse comando executa uma rodada completa conforme `pipelineMode`, `syncStrategy` e demais configurações.

## 8. Rodar em modo agendado

```bash
npm run cli -- schedule
```

Por padrão, o cron inicial é:

```txt
0 3,9,15,21 * * *
```

## 9. Fluxo mínimo com Docker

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

Suba o container:

```bash
docker compose up -d --build
```

Crie a configuração dentro do volume:

```bash
docker compose run --rm cnpj-db-runner init
```

Execute uma rodada manual:

```bash
docker compose run --rm cnpj-db-runner once
```

Acompanhe logs:

```bash
docker compose logs -f cnpj-db-runner
```

## Próximos passos

- Ajustar agenda: [`configuration.md`](configuration.md)
- Entender comandos: [`commands.md`](commands.md)
- Escolher modo de pipeline: [`pipelines.md`](pipelines.md)
- Operar em Docker: [`docker.md`](docker.md)
