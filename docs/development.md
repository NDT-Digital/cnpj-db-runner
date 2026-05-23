# Desenvolvimento

Guia para trabalhar no código do CNPJ DB Runner.

## Instalar

```bash
npm install
```

## Scripts

| Script | Uso |
| --- | --- |
| `npm run cli -- <command>` | Executa CLI em TypeScript. |
| `npm run dev` | Executa `src/index.ts`. |
| `npm run build` | Compila para `dist`. |
| `npm start` | Executa `dist/index.js`. |
| `npm run once` | Atalho para execução única. |
| `npm run doctor` | Atalho para doctor. |
| `npm run print-config` | Atalho para print-config. |
| `npm run typecheck` | TypeScript sem emitir arquivos. |
| `npm run lint` | ESLint. |
| `npm test` | Vitest. |
| `npm run check` | `typecheck` + `lint` + `build`. |
| `npm run format` | Prettier write. |
| `npm run format:check` | Prettier check. |
| `npm run loader:version` | Ver versão do Loader. |
| `npm run loader:doctor` | Rodar doctor direto do Loader. |

## Validação antes de commit

```bash
npm run check
npm test
npm run format:check
```

Observação: atualmente `npm run check` executa `typecheck`, `lint` e `build`. Se quiser incluir testes no check, ajuste o `package.json`.

## Testar CLI local

```bash
npm run cli -- --help
npm run cli -- init
npm run cli -- print-config
npm run cli -- once
```

## Testar montagem de comandos sem executar Loader

```bash
npm run cli -- config set dryRun true
npm run cli -- once
npm run cli -- config set dryRun false
```

## Estrutura de código

```txt
src/index.ts                  entrada CLI
src/config/                   configuração, schema e arquivos
src/loader/                   montagem/execução de comandos do Loader
src/logging/                  logger JSON
src/runner/                   pipeline, estado e webhooks
src/scheduler/                cron e agendamento
src/utils/                    utilitários
src/tests/                    testes
```

## CI

O CI roda em `push` para todas as branches.

Fluxo esperado:

```txt
checkout
setup node 24
npm ci
npm run check
```

Como o Loader está no npm público, o CI não precisa de token npm nem `.npmrc` especial.

## Docker Publish

O publish da imagem roda em tags:

```txt
v*.*.*
```

Exemplo:

```bash
git tag v1.0.1
git push origin v1.0.1
```

O workflow publica:

```txt
ghcr.io/ndt-digital/cnpj-db-runner:v1.0.1
ghcr.io/ndt-digital/cnpj-db-runner:latest
```

## Dependência do Loader

O Runner usa:

```txt
@danielarndt0/cnpj-db-loader
```

Atualizar para última versão:

```bash
npm install @danielarndt0/cnpj-db-loader@latest
npm run loader:version
```

Commit recomendado quando atualizar:

```txt
atualizada versão do CNPJ DB Loader
```

## Release

Checklist básico:

1. atualizar versão do `package.json`, se aplicável;
2. rodar `npm run check`;
3. rodar `npm test`;
4. atualizar README/docs, se necessário;
5. abrir PR para `main`;
6. merge;
7. criar tag `vX.Y.Z`;
8. publicar imagem via workflow.

## Convenções

- Mensagens, docs e comentários podem ficar em PT-BR.
- Campos técnicos, env vars, eventos e payloads devem ficar em inglês.
- Segredos não devem aparecer em logs.
- Configuração operacional deve preferir `config.json`, não `.env`.
