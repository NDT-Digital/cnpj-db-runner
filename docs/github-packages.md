# Instalação do Loader via GitHub Packages

O `LOADER_BIN` do `.env` define apenas o comando que o Runner chama em runtime.

A instalação do pacote `@danielarndt0/cnpj-db-loader` acontece durante o build da imagem Docker. Como o Loader está no GitHub Packages, o build precisa de um token com permissão de leitura de packages.

## 1. Token necessário

Crie um Personal Access Token classic no GitHub com, no mínimo:

```txt
read:packages
```

Se o package estiver associado a um repositório privado, o token também pode precisar de acesso ao repositório correspondente.

## 2. Build local com Docker Compose

No terminal, exporte o token antes do build:

```bash
export GITHUB_PACKAGES_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx
```

Depois rode:

```bash
docker compose build
```

ou:

```bash
docker compose up -d --build
```

O `docker-compose.yml` passa esse token como BuildKit secret para o Dockerfile.

## 3. Build local sem Compose

```bash
export GITHUB_PACKAGES_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx

docker build \
  --secret id=github_token,env=GITHUB_PACKAGES_TOKEN \
  --build-arg LOADER_PACKAGE=@danielarndt0/cnpj-db-loader@2.2.0 \
  --build-arg GITHUB_NPM_SCOPE=@danielarndt0 \
  -t cnpj-db-runner:latest .
```

## 4. GitHub Actions

No repositório do Runner, cadastre um secret chamado:

```txt
GH_PACKAGES_TOKEN
```

Valor: um PAT classic com `read:packages`.

O workflow de publicação Docker usa esse secret para instalar o Loader durante o build da imagem.

## 5. Por que não colocar o token no .env?

Porque o `.env` é carregado no container em runtime.

O token do GitHub Packages só é necessário no build da imagem. Depois que o Loader foi instalado dentro da imagem, o Runner só precisa executar o binário `cnpj-db-loader`.

Também é mais seguro usar BuildKit secret, porque o token não fica salvo em layer da imagem.
