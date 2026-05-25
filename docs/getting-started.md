# Primeiros passos

Este guia mostra o caminho mínimo para instalar, configurar e executar o CNPJ DB Runner.

## 1. Instalar dependências

```bash
npm install
```

Validar o projeto:

```bash
npm run check
```

Verificar o CNPJ DB Loader instalado pelo Runner:

```bash
npm run loader:version
npm run cli -- --version
```

## 2. Criar arquivos de configuração

```bash
npm run cli -- init
```

Por padrão, os arquivos são criados em:

```txt
~/.cnpj-db-runner/config.json
~/.cnpj-db-runner/secrets.json
~/.cnpj-db-runner/state.json
```

No Docker, o diretório padrão é:

```txt
/home/runner/.cnpj-db-runner
```

## 3. Configurar banco de dados

Opção via arquivo de segredos:

```bash
npm run cli -- secrets set postgresUrl "postgres://postgres:postgres@localhost:5432/cnpj"
```

Opção via `.env`:

```env
POSTGRES_URL=postgres://postgres:postgres@localhost:5432/cnpj
```

No Docker, normalmente o host será o nome do serviço do PostgreSQL:

```env
POSTGRES_URL=postgres://postgres:postgres@postgres:5432/cnpj
```

## 4. Escolher pipeline

Para executar apenas verificação:

```bash
npm run cli -- config set pipelineMode check_only
```

Para executar fluxo completo:

```bash
npm run cli -- config set pipelineMode full_sync
```

## 5. Escolher formato de log

Produção/Docker:

```bash
npm run cli -- config set output.logFormat json
```

Terminal local:

```bash
npm run cli -- config set output.logFormat pretty
```

## 6. Executar uma rodada manual

```bash
npm run cli -- once
```

Com override pontual de pipeline e log:

```bash
npm run cli -- once --pipeline-mode check_only --log-format pretty
```

## 7. Executar agendado

```bash
npm run cli -- schedule
```

No Docker:

```bash
docker compose up -d --build
```
