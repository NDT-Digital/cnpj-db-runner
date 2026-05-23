# syntax=docker/dockerfile:1.7

FROM node:24-alpine AS build

WORKDIR /app

COPY package.json package-lock.json tsconfig.json ./

RUN --mount=type=secret,id=npmrc,required=false \
  --mount=type=secret,id=github_token,required=false \
  set -eu; \
  if [ -f /run/secrets/npmrc ]; then \
  NPM_CONFIG_USERCONFIG=/run/secrets/npmrc npm ci; \
  elif [ -f /run/secrets/github_token ]; then \
  TOKEN="$(cat /run/secrets/github_token)"; \
  printf "registry=https://registry.npmjs.org/\n@danielarndt0:registry=https://npm.pkg.github.com/\n//npm.pkg.github.com/:_authToken=%s\n" "$TOKEN" > /tmp/.npmrc; \
  NPM_CONFIG_USERCONFIG=/tmp/.npmrc npm ci; \
  rm -f /tmp/.npmrc; \
  else \
  echo "Missing npm auth secret. Provide either 'npmrc' or 'github_token'." >&2; \
  exit 1; \
  fi; \
  npm cache clean --force

COPY src ./src

RUN npm run build

FROM node:24-alpine AS runtime

WORKDIR /app

ENV NODE_ENV=production
ENV CNPJ_DB_RUNNER_HOME=/home/runner/.cnpj-db-runner
ENV PATH=/app/node_modules/.bin:$PATH

COPY package.json package-lock.json ./

RUN --mount=type=secret,id=npmrc,required=false \
  --mount=type=secret,id=github_token,required=false \
  set -eu; \
  if [ -f /run/secrets/npmrc ]; then \
  NPM_CONFIG_USERCONFIG=/run/secrets/npmrc npm ci --omit=dev; \
  elif [ -f /run/secrets/github_token ]; then \
  TOKEN="$(cat /run/secrets/github_token)"; \
  printf "registry=https://registry.npmjs.org/\n@danielarndt0:registry=https://npm.pkg.github.com/\n//npm.pkg.github.com/:_authToken=%s\n" "$TOKEN" > /tmp/.npmrc; \
  NPM_CONFIG_USERCONFIG=/tmp/.npmrc npm ci --omit=dev; \
  rm -f /tmp/.npmrc; \
  else \
  echo "Missing npm auth secret. Provide either 'npmrc' or 'github_token'." >&2; \
  exit 1; \
  fi; \
  npm cache clean --force

COPY --from=build /app/dist ./dist
COPY README.md .env.example ./
COPY docs ./docs

RUN mkdir -p /data/federal-revenue /home/runner/.cnpj-db-runner \
  && addgroup -S runner \
  && adduser -S runner -G runner \
  && chown -R runner:runner /app /data /home/runner

USER runner

VOLUME ["/data/federal-revenue", "/home/runner/.cnpj-db-runner"]

ENTRYPOINT ["node", "dist/index.js"]
CMD ["schedule"]