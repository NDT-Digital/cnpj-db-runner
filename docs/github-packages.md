# Instalação do Loader via GitHub Packages

O projeto mantém o CNPJ DB Loader como dependência direta:

```txt
@danielarndt0/cnpj-db-loader@2.2.0
```

Isso permite testar localmente o Runner chamando o binário `cnpj-db-loader` instalado em `node_modules/.bin`.

## 1. Token necessário

Crie um **Personal Access Token classic** no GitHub com, no mínimo:

```txt
read:packages
```

Se o package estiver associado a um repositório privado, o token também pode precisar de acesso ao repositório correspondente.

## 2. Autenticação local no escopo do projeto

Este projeto não depende do `.npmrc` global do Windows.

Use o fluxo abaixo:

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

Depois instale:

```bash
npm install
npm run loader:version
npm run build
```

O comando `npmrc:setup` cria este arquivo local:

```txt
./.npmrc
```

Esse arquivo fica ignorado pelo Git. Assim, o token permanece somente neste projeto e não vai para o repositório.

Para remover a autenticação local do projeto:

```bash
npm run npmrc:clean
```

## 3. Alternativa com variável de ambiente

Também é possível não criar `.env.npm` e informar a variável no terminal:

Windows CMD:

```bat
set GITHUB_PACKAGES_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx
npm run npmrc:setup
npm install
```

PowerShell:

```powershell
$env:GITHUB_PACKAGES_TOKEN="ghp_xxxxxxxxxxxxxxxxxxxx"
npm run npmrc:setup
npm install
```

Linux/macOS:

```bash
export GITHUB_PACKAGES_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx
npm run npmrc:setup
npm install
```

## 4. Docker Compose

Para Docker, o token continua entrando apenas no build, como secret:

```bash
export GITHUB_PACKAGES_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx
docker compose up -d --build
```

O `docker-compose.yml` passa esse valor como BuildKit secret para o Dockerfile. O token não fica salvo na imagem final.

## 5. Build Docker sem Compose

```bash
export GITHUB_PACKAGES_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx

docker build \
  --secret id=github_token,env=GITHUB_PACKAGES_TOKEN \
  -t cnpj-db-runner:latest .
```

## 6. GitHub Actions

No repositório do Runner, cadastre um secret chamado:

```txt
GH_PACKAGES_TOKEN
```

Valor: um PAT classic com `read:packages`.

O workflow executa `npm run npmrc:setup` antes do `npm install`, usando esse secret.

## 7. Onde não colocar o token

Não coloque token real em arquivos versionados, como:

```txt
.env.example
.env.npm.example
.npmrc.example
README.md
Dockerfile
package.json
```

Arquivos locais aceitos e ignorados pelo Git:

```txt
.env.npm
.env.local
.env
.npmrc
```
