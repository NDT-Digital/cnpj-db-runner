# Docker

A imagem do Runner instala o projeto e usa o CNPJ DB Loader como dependência npm pública.

## Compose

Arquivo principal:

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

## Volumes

| Volume                                         | Uso                                                     |
| ---------------------------------------------- | ------------------------------------------------------- |
| `./data/federal-revenue:/data/federal-revenue` | ZIPs, extraídos, sanitizados e manifesto do Loader.     |
| `./data/runner:/home/runner/.cnpj-db-runner`   | `config.json`, `secrets.json` e `state.json` do Runner. |

## `.env.docker`

```env
NODE_ENV=production
LOG_LEVEL=info
LOG_FORMAT=json
LOADER_BIN=cnpj-db-loader
POSTGRES_URL=postgres://postgres:postgres@postgres:5432/cnpj
WEBHOOK_URL=
WEBHOOK_SECRET=
FEDERAL_REVENUE_SHARE_TOKEN=
```

## Comandos úteis

```bash
docker compose up -d --build
docker compose logs -f cnpj-db-runner
docker compose run --rm cnpj-db-runner init
docker compose run --rm cnpj-db-runner once --pipeline-mode check_only --log-format pretty
docker compose down
```

## Publicação

O workflow `Docker Publish` publica no GHCR quando uma tag `v*.*.*` é enviada.

```bash
git tag v1.1.0
git push origin v1.1.0
```
