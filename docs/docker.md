# Docker

O Runner foi pensado para rodar como serviço contínuo em Docker.

## Dockerfile

O Dockerfile usa build multi-stage:

1. instala dependências;
2. compila TypeScript;
3. instala somente dependências de produção;
4. executa `node dist/index.js` como usuário não-root.

Como o `@danielarndt0/cnpj-db-loader` está no npm público, o build não precisa de token npm.

## Compose recomendado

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

## `.env.docker`

```env
NODE_ENV=production
LOG_LEVEL=info
LOADER_BIN=cnpj-db-loader
POSTGRES_URL=postgres://postgres:postgres@postgres:5432/cnpj
WEBHOOK_URL=
WEBHOOK_SECRET=
FEDERAL_REVENUE_SHARE_TOKEN=
```

## Volumes

| Volume local | Container | Uso |
| --- | --- | --- |
| `./data/federal-revenue` | `/data/federal-revenue` | ZIPs, extraídos, sanitizados e manifesto do Loader. |
| `./data/runner` | `/home/runner/.cnpj-db-runner` | `config.json`, `secrets.json` e `state.json`. |

## Comandos Docker úteis

Subir:

```bash
docker compose up -d --build
```

Inicializar config:

```bash
docker compose run --rm cnpj-db-runner init
```

Ver config final:

```bash
docker compose run --rm cnpj-db-runner print-config
```

Executar uma rodada:

```bash
docker compose run --rm cnpj-db-runner once
```

Executar doctor:

```bash
docker compose run --rm cnpj-db-runner doctor
```

Logs:

```bash
docker compose logs -f cnpj-db-runner
```

Parar:

```bash
docker compose down
```

## Build manual

```bash
docker build -t cnpj-db-runner:latest .
```

Rodar sem Compose:

```bash
docker run --rm \
  --env-file .env.docker \
  -v ./data/federal-revenue:/data/federal-revenue \
  -v ./data/runner:/home/runner/.cnpj-db-runner \
  cnpj-db-runner:latest once
```

## Publicação da imagem

O workflow de Docker Publish roda em tags:

```txt
v*.*.*
```

Exemplo:

```bash
git tag v1.0.0
git push origin v1.0.0
```

Tags publicadas:

```txt
ghcr.io/ndt-digital/cnpj-db-runner:v1.0.0
ghcr.io/ndt-digital/cnpj-db-runner:latest
```

## Boas práticas

- Não grave segredos dentro da imagem.
- Use `.env.docker` para runtime.
- Use volume persistente para `/home/runner/.cnpj-db-runner`.
- Use volume persistente para `/data/federal-revenue`.
- Colete logs via Docker/Loki/Promtail/Grafana, se aplicável.
