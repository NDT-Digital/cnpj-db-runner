# CNPJ DB Runner

Executor Docker-first para o **CNPJ DB Loader**.

O Runner não substitui o Loader. Ele é uma camada de orquestração responsável por agendar execuções, montar comandos, chamar o binário `cnpj-db-loader`, capturar `stdout`/`stderr`, gerar logs JSON estruturados e, opcionalmente, enviar webhooks.

## Objetivo

O **CNPJ DB Runner** existe para automatizar a execução do **CNPJ DB Loader** em ambientes contínuos, principalmente Docker.

Responsabilidade do Runner:

- agendar verificações;
- executar o Loader por CLI;
- controlar execução única ou agendada;
- evitar execuções concorrentes;
- registrar logs estruturados;
- manter estado local;
- enviar webhook opcional.

Responsabilidade do Loader:

- consultar a Receita Federal;
- baixar arquivos ZIP;
- extrair arquivos;
- validar estrutura;
- sanitizar dados;
- importar no PostgreSQL;
- materializar tabelas finais.

## Requisitos

- Node.js `>=20`
- npm
- PostgreSQL acessível pelo Loader
- Docker e Docker Compose, se for executar em container

O Runner utiliza o pacote público:

```txt
@danielarndt0/cnpj-db-loader
```

## Instalação local

```bash
npm install
```

Validar ambiente de desenvolvimento:

```bash
npm run check
```

Buildar:

```bash
npm run build
```

Verificar se o Loader está disponível:

```bash
npm run loader:version
```

## Uso local da CLI

Durante o desenvolvimento, use:

```bash
npm run cli -- <command>
```

Exemplos:

```bash
npm run cli -- --help
npm run cli -- init
npm run cli -- doctor
npm run cli -- print-config
npm run cli -- once
```

Após o build, a execução equivalente é:

```bash
node dist/index.js <command>
```

Exemplo:

```bash
node dist/index.js doctor
```

## Início rápido

### 1. Criar configuração inicial

```bash
npm run cli -- init
```

Esse comando cria a estrutura local do Runner em:

```txt
~/.cnpj-db-runner
```

Arquivos principais:

```txt
~/.cnpj-db-runner/config.json   configuração operacional
~/.cnpj-db-runner/secrets.json  segredos opcionais
~/.cnpj-db-runner/state.json    estado interno do Runner
```

### 2. Configurar conexão com PostgreSQL

Você pode configurar a URL do banco por variável de ambiente:

```env
POSTGRES_URL=postgres://postgres:postgres@localhost:5432/cnpj
```

Ou salvar no arquivo de segredos do Runner:

```bash
npm run cli -- secrets set postgresUrl "postgres://postgres:postgres@localhost:5432/cnpj"
```

### 3. Conferir configuração final

```bash
npm run cli -- print-config
```

Esse comando mostra a configuração final com dados sensíveis mascarados.

### 4. Executar uma rodada manual

```bash
npm run cli -- once
```

### 5. Executar em modo agendado

```bash
npm run cli -- schedule
```

Ou, após build:

```bash
npm start
```

## Comandos estáveis

### `init`

Cria os arquivos iniciais de configuração do Runner.

```bash
npm run cli -- init
```

### `schedule`

Executa o Runner em modo contínuo, respeitando o cron configurado.

```bash
npm run cli -- schedule
```

Esse é o comando padrão usado no Docker.

### `once`

Executa uma única rodada do Runner e encerra o processo.

```bash
npm run cli -- once
```

Útil para testes locais, execução manual ou troubleshooting.

### `doctor`

Valida o ambiente do Runner.

```bash
npm run cli -- doctor
```

Esse comando deve verificar configuração, diretórios, secrets e disponibilidade do Loader.

### `print-config`

Mostra a configuração final carregada pelo Runner, com dados sensíveis mascarados.

```bash
npm run cli -- print-config
```

### `config path`

Mostra o caminho do arquivo de configuração operacional.

```bash
npm run cli -- config path
```

### `config show`

Mostra o conteúdo atual do `config.json`.

```bash
npm run cli -- config show
```

### `config set`

Altera uma configuração operacional persistida.

```bash
npm run cli -- config set schedule.cron "0 3,9,15,21 * * *"
npm run cli -- config set pipelineMode full_sync
npm run cli -- config set syncStrategy on_new_reference
```

### `secrets path`

Mostra o caminho do arquivo de segredos.

```bash
npm run cli -- secrets path
```

### `secrets set`

Salva um segredo no `secrets.json`.

```bash
npm run cli -- secrets set postgresUrl "postgres://postgres:postgres@localhost:5432/cnpj"
npm run cli -- secrets set webhookUrl "https://api.exemplo.com/webhooks/cnpj-db-runner"
npm run cli -- secrets set webhookSecret "uma-chave-secreta"
```

## Scripts npm

| Script | Descrição |
| --- | --- |
| `npm run cli -- <command>` | Executa a CLI local em TypeScript. |
| `npm run dev` | Executa `src/index.ts` diretamente. |
| `npm run build` | Compila o projeto TypeScript para `dist`. |
| `npm start` | Executa `node dist/index.js`. |
| `npm run once` | Executa uma rodada única. |
| `npm run doctor` | Executa o doctor do Runner. |
| `npm run print-config` | Imprime a configuração final. |
| `npm run typecheck` | Executa validação TypeScript. |
| `npm run lint` | Executa ESLint. |
| `npm test` | Executa testes com Vitest. |
| `npm run check` | Executa typecheck, lint e build. |
| `npm run format` | Formata arquivos com Prettier. |
| `npm run format:check` | Verifica formatação. |
| `npm run loader:version` | Mostra a versão do CNPJ DB Loader. |
| `npm run loader:doctor` | Executa diretamente o doctor do Loader. |

## Configuração

O Runner usa três fontes de configuração:

```txt
1. config.json
2. secrets.json
3. variáveis de ambiente
```

### Configuração operacional

Fica em:

```txt
~/.cnpj-db-runner/config.json
```

No Docker:

```txt
/home/runner/.cnpj-db-runner/config.json
```

Esse arquivo deve guardar opções como:

- cron;
- timezone;
- modo de pipeline;
- estratégia de sincronização;
- diretórios de dados;
- retries;
- flags operacionais.

### Segredos

Ficam em:

```txt
~/.cnpj-db-runner/secrets.json
```

Ou podem ser enviados via variáveis de ambiente.

Use segredos para:

- `POSTGRES_URL`;
- `WEBHOOK_URL`;
- `WEBHOOK_SECRET`;
- `FEDERAL_REVENUE_SHARE_TOKEN`.

### `.env` mínimo

Para execução local:

```env
NODE_ENV=development
LOG_LEVEL=info
LOADER_BIN=cnpj-db-loader

POSTGRES_URL=postgres://postgres:postgres@localhost:5432/cnpj
WEBHOOK_URL=
WEBHOOK_SECRET=
FEDERAL_REVENUE_SHARE_TOKEN=
```

O `.env` não deve carregar toda a configuração operacional do Runner. Agenda, pipeline, retries e diretórios devem ficar no `config.json`.

## Docker

### `.env.docker`

Exemplo:

```env
NODE_ENV=production
LOG_LEVEL=info
LOADER_BIN=cnpj-db-loader

POSTGRES_URL=postgres://postgres:postgres@postgres:5432/cnpj
WEBHOOK_URL=
WEBHOOK_SECRET=
FEDERAL_REVENUE_SHARE_TOKEN=
```

### `docker-compose.yml`

```yaml
services:
  cnpj-db-runner:
    build:
      context: .
      dockerfile: Dockerfile

    image: cnpj-db-runner:latest
    container_name: cnpj-db-runner

    restart: unless-stopped

    env_file:
      - .env.docker

    volumes:
      - ./data/federal-revenue:/data/federal-revenue
      - ./data/runner:/home/runner/.cnpj-db-runner

    command: ["schedule"]
```

### Subir com Docker Compose

```bash
docker compose up -d --build
```

### Criar configuração inicial no volume Docker

```bash
docker compose run --rm cnpj-db-runner init
```

### Executar uma rodada manual no Docker

```bash
docker compose run --rm cnpj-db-runner once
```

### Ver logs

```bash
docker compose logs -f cnpj-db-runner
```

## Modos de pipeline

| Mode | Descrição |
| --- | --- |
| `check_only` | Executa apenas `federal-revenue check`. |
| `download_only` | Executa download da referência. |
| `download_extract` | Executa download e extração. |
| `download_extract_validate` | Executa download, extração e validação. |
| `download_extract_validate_sanitize` | Executa download, extração, validação e sanitização. |
| `load_only` | Executa preparação e `import load`. |
| `materialize_only` | Executa `import materialize` a partir de uma pasta já sanitizada. |
| `full_import` | Executa `import` a partir de uma pasta já sanitizada. |
| `full_sync` | Executa `federal-revenue sync`. Recomendado para produção. |

Configurar modo principal:

```bash
npm run cli -- config set pipelineMode full_sync
```

## Estratégias de sincronização

### `on_new_reference`

Executa o pipeline somente quando houver nova referência detectada.

```bash
npm run cli -- config set syncStrategy on_new_reference
```

### `always`

Executa o pipeline em todo agendamento, mesmo que a referência já tenha sido processada.

```bash
npm run cli -- config set syncStrategy always
```

## Configuração de agenda

Exemplo para executar quatro vezes ao dia:

```bash
npm run cli -- config set schedule.cron "0 3,9,15,21 * * *"
```

Timezone:

```bash
npm run cli -- config set schedule.timezone "America/Sao_Paulo"
```

## Referência da Receita Federal

### Última referência disponível

```bash
npm run cli -- config set federalRevenue.referenceMode latest
```

### Mês atual

```bash
npm run cli -- config set federalRevenue.referenceMode current
```

### Referência explícita

```bash
npm run cli -- config set federalRevenue.referenceMode explicit
npm run cli -- config set federalRevenue.reference 2026-05
```

## Webhooks

O webhook é opcional.

Ele permite que o Runner avise outro sistema quando eventos importantes acontecerem, como:

- pipeline concluído;
- pipeline com falha;
- nova referência encontrada;
- comando do Loader com erro.

Exemplo de configuração:

```bash
npm run cli -- config set webhook.enabled true
npm run cli -- secrets set webhookUrl "https://api.exemplo.com/internal/webhooks/cnpj-db-runner"
npm run cli -- secrets set webhookSecret "uma-chave-secreta"
```

O `webhookSecret` é usado para assinar o payload. Ele não criptografa o conteúdo; ele permite que a API receptora valide origem e integridade.

## Logs

Os logs são emitidos em JSON por linha no `stdout`.

Exemplo:

```json
{
  "timestamp": "2026-05-23T18:30:00.000Z",
  "level": "info",
  "service": "cnpj-db-runner",
  "event": "pipeline_started",
  "jobId": "job_20260523_183000",
  "message": "Pipeline iniciado."
}
```

Campos sensíveis são mascarados:

- `POSTGRES_URL`;
- `WEBHOOK_SECRET`;
- `FEDERAL_REVENUE_SHARE_TOKEN`.

## Publicação Docker

A imagem é publicada no GitHub Container Registry quando uma tag semântica é enviada:

```bash
git tag v1.0.0
git push origin v1.0.0
```

Imagem:

```txt
ghcr.io/ndt-digital/cnpj-db-runner
```

Tags geradas:

```txt
v1.0.0
latest
```

## Solução de problemas

### `cnpj-db-loader` não encontrado

Verifique se as dependências foram instaladas:

```bash
npm install
```

Teste:

```bash
npm run loader:version
```

### Erro no banco de dados

Confirme a variável:

```env
POSTGRES_URL=postgres://postgres:postgres@localhost:5432/cnpj
```

No Docker, o host normalmente deve ser o nome do service do PostgreSQL, por exemplo:

```env
POSTGRES_URL=postgres://postgres:postgres@postgres:5432/cnpj
```

### Configuração não está sendo persistida no Docker

Confirme o volume:

```yaml
volumes:
  - ./data/runner:/home/runner/.cnpj-db-runner
```

### Preciso recriar a configuração

Local:

```bash
npm run cli -- init
```

Docker:

```bash
docker compose run --rm cnpj-db-runner init
```
