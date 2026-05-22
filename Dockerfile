# syntax=docker/dockerfile:1.7

FROM node:24-alpine AS build

WORKDIR /app

COPY package.json package-lock.json tsconfig.json ./
RUN npm install

COPY src ./src
RUN npm run build

FROM node:24-alpine AS runtime

ARG LOADER_PACKAGE=@danielarndt0/cnpj-db-loader@2.2.0
ARG GITHUB_NPM_SCOPE=@danielarndt0

ENV NODE_ENV=production
ENV LOG_LEVEL=info
ENV LOADER_BIN=cnpj-db-loader
ENV CNPJ_DB_RUNNER_HOME=/home/runner/.cnpj-db-runner

WORKDIR /app

# Instala o CNPJ DB Loader globalmente.
# Se o pacote estiver no GitHub Packages, informe o token no build com:
#   export GITHUB_PACKAGES_TOKEN=ghp_xxx
#   docker build --secret id=github_token,env=GITHUB_PACKAGES_TOKEN .
# O token é montado como secret temporário e não fica salvo na imagem final.
RUN --mount=type=secret,id=github_token,required=false \
  set -eu; \
  if [ -f /run/secrets/github_token ]; then \
    TOKEN="$(cat /run/secrets/github_token)"; \
    printf "%s:registry=https://npm.pkg.github.com\n//npm.pkg.github.com/:_authToken=%s\nalways-auth=true\n" "${GITHUB_NPM_SCOPE}" "${TOKEN}" > /tmp/.npmrc; \
    NPM_CONFIG_USERCONFIG=/tmp/.npmrc npm install -g "${LOADER_PACKAGE}"; \
    rm -f /tmp/.npmrc; \
  else \
    echo "GitHub Packages token não informado; tentando instalar pelo registry padrão do npm."; \
    npm install -g "${LOADER_PACKAGE}"; \
  fi; \
  npm cache clean --force

COPY --from=build /app/dist ./dist
COPY package.json README.md .env.example ./
COPY docs ./docs

RUN mkdir -p /data/federal-revenue /home/runner/.cnpj-db-runner \
  && addgroup -S runner \
  && adduser -S runner -G runner \
  && chown -R runner:runner /app /data /home/runner

USER runner

VOLUME ["/data/federal-revenue", "/home/runner/.cnpj-db-runner"]

ENTRYPOINT ["node", "dist/index.js"]
CMD ["schedule"]
