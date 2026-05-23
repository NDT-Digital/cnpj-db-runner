# CNPJ DB Runner

Executor Docker-first para o **CNPJ DB Loader**.

O Runner não substitui o Loader. Ele agenda execuções, monta comandos, chama o binário `cnpj-db-loader`, captura `stdout`/`stderr`, gera logs JSON estruturados e, opcionalmente, envia webhooks.

## Stack

- Node.js `>=20`
- TypeScript
- Docker
- `execa` para execução segura do Loader
- `node-cron` para agendamento
- `zod` para validação de configuração
- Sem UI
- Sem Redis obrigatório
- Sem e-mail

## Como a configuração funciona

O `.env` não é mais o lugar principal para configurar agenda, pipeline e opções operacionais.

Agora o Runner usa:

```txt
~/.cnpj-db-runner/config.json   configuração operacional
~/.cnpj-db-runner/secrets.json  segredos opcionais
~/.cnpj-db-runner/state.json    estado interno do Runner
```

No Docker, esse diretório fica em:

```txt
/home/runner/.cnpj-db-runner
```

E é persistido pelo Compose em:

```txt
./data/runner
```

## `.env` mínimo

```env
NODE_ENV=production
LOG_LEVEL=info
LOADER_BIN=cnpj-db-loader

POSTGRES_URL=postgres://postgres:postgres@postgres:5432/cnpj
WEBHOOK_URL=
WEBHOOK_SECRET=
FEDERAL_REVENUE_SHARE_TOKEN=
```

Use o `.env` para runtime básico e segredos. Use o `config.json` para agenda, pipeline, timezone, retries, diretórios e demais opções.

## Instalação local

O Runner mantém o `@danielarndt0/cnpj-db-loader` como dependência direta para facilitar testes locais.
Como o Loader está no GitHub Packages, autentique o npm antes do primeiro `npm install`.

A autenticação é local do projeto, não global no Windows:

```bash
cp .env.npm.example .env.npm
```

Edite o `.env.npm`:

```env
GITHUB_PACKAGES_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx
```

Gere o `.npmrc` local do projeto:

```bash
npm run npmrc:setup
```

Depois rode:

```bash
npm install
npm run build
npm run loader:version
```

O arquivo `.npmrc` gerado fica ignorado pelo Git. Para remover:

```bash
npm run npmrc:clean
```

Criar a configuração inicial:

```bash
npm run start -- init
```

Executar uma vez:

```bash
npm run start -- once
```

Executar agendado:

```bash
npm start
```

## Docker

Copie o `.env.example`:

```bash
cp .env.example .env
```

Como o `@danielarndt0/cnpj-db-loader` está no GitHub Packages, exporte um token antes do build da imagem:

```bash
export GITHUB_PACKAGES_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx
```

Esse token é usado apenas no build para instalar as dependências privadas. Ele não deve ficar no `.env` de runtime.

Suba com Docker Compose:

```bash
docker compose up -d --build
```

Crie a configuração inicial dentro do volume persistente:

```bash
docker compose run --rm cnpj-db-runner init
```

Acompanhe os logs:

```bash
docker compose logs -f cnpj-db-runner
```

Execute uma rodada manual:

```bash
docker compose run --rm cnpj-db-runner once
```

## Configurar pelo CLI

Ver caminhos:

```bash
cnpj-db-runner config path
cnpj-db-runner secrets path
```

Ver configuração final com segredos mascarados:

```bash
cnpj-db-runner print-config
```

Alterar agenda:

```bash
cnpj-db-runner config set schedule.cron "0 3,9,15,21 * * *"
```

Executar sempre em todo agendamento:

```bash
cnpj-db-runner config set syncStrategy always
```

Voltar para executar apenas quando houver referência nova:

```bash
cnpj-db-runner config set syncStrategy on_new_reference
```

Alterar modo de pipeline:

```bash
cnpj-db-runner config set pipelineMode full_sync
```

Configurar referência explícita:

```bash
cnpj-db-runner config set federalRevenue.referenceMode explicit
cnpj-db-runner config set federalRevenue.reference 2026-05
```

Configurar segredo pelo arquivo `secrets.json`:

```bash
cnpj-db-runner secrets set postgresUrl "postgres://postgres:postgres@postgres:5432/cnpj"
```

No Docker, prefixe com:

```bash
docker compose run --rm cnpj-db-runner
```

Exemplo:

```bash
docker compose run --rm cnpj-db-runner config set schedule.cron "0 3,9,15,21 * * *"
```

## Modos de pipeline

| Mode                                 | Descrição                                                      |
| ------------------------------------ | -------------------------------------------------------------- |
| `check_only`                         | Executa apenas `federal-revenue check`.                        |
| `download_only`                      | Executa download da referência.                                |
| `download_extract`                   | Download + extração.                                           |
| `download_extract_validate`          | Download + extração + validação.                               |
| `download_extract_validate_sanitize` | Download + extração + validação + sanitização.                 |
| `load_only`                          | Download + preparação + `import load`.                         |
| `materialize_only`                   | Executa `import materialize` a partir de uma pasta sanitizada. |
| `full_import`                        | Executa `import` a partir de uma pasta sanitizada.             |
| `full_sync`                          | Executa `federal-revenue sync`. Recomendado para produção.     |

## Logs

Os logs são emitidos em JSON por linha:

```json
{
  "timestamp": "2026-05-22T18:30:00.000Z",
  "level": "info",
  "service": "cnpj-db-runner",
  "event": "pipeline_started",
  "jobId": "job_20260522_183000",
  "message": "Pipeline iniciado."
}
```

Campos sensíveis como `POSTGRES_URL`, `WEBHOOK_SECRET` e `FEDERAL_REVENUE_SHARE_TOKEN` são mascarados nos logs e webhooks.

## GitHub Packages

O Loader fica como dependência direta do projeto:

```txt
@danielarndt0/cnpj-db-loader@2.2.0
```

A raiz do projeto possui `.npmrc` apontando o escopo `@danielarndt0` para o GitHub Packages, mas o token deve ficar fora do repositório.

Para instalação local, use o `.npmrc` do usuário. Para Docker, passe o token por BuildKit secret:

```bash
export GITHUB_PACKAGES_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx

docker build \
  --secret id=github_token,env=GITHUB_PACKAGES_TOKEN \
  -t cnpj-db-runner:latest .
```

Leia também:

- [`docs/configuration.md`](docs/configuration.md)
- [`docs/github-packages.md`](docs/github-packages.md)
- [`docs/events-and-webhooks.md`](docs/events-and-webhooks.md)

## Solução de problemas no `npm install`

Se o `npm install` tentar baixar pacotes de um endereço como:

```txt
packages.applied-caas-gateway1.internal.api.openai.org
```

isso significa que o `package-lock.json` foi gerado com um registry interno do ambiente de criação. Este projeto deve usar o registry público do npm para as dependências normais do Runner:

```txt
https://registry.npmjs.org/
```

Para corrigir localmente:

```bash
npm config set registry https://registry.npmjs.org/
rd /s /q node_modules
del package-lock.json
npm install
```

No PowerShell, use:

```powershell
npm config set registry https://registry.npmjs.org/
Remove-Item -Recurse -Force node_modules, package-lock.json
npm install
```

Se aparecer `EPERM` no Windows, feche VS Code, terminais, processos Node e containers que possam estar usando a pasta antes de remover `node_modules`.
