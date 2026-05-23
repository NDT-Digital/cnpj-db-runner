# syntax=docker/dockerfile:1.7

FROM node:24-alpine AS build

WORKDIR /app

COPY package.json package-lock.json tsconfig.json ./

RUN npm ci

COPY src ./src

RUN npm run build

FROM node:24-alpine AS runtime

WORKDIR /app

ENV NODE_ENV=production
ENV CNPJ_DB_RUNNER_HOME=/home/runner/.cnpj-db-runner
ENV PATH=/app/node_modules/.bin:$PATH

COPY package.json package-lock.json ./

RUN npm ci --omit=dev \
  && npm cache clean --force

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