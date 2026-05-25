# Desenvolvimento

## Scripts

| Script                     | Descrição                        |
| -------------------------- | -------------------------------- |
| `npm run cli -- <command>` | Executa a CLI em TypeScript.     |
| `npm run build`            | Compila com TypeScript.          |
| `npm start`                | Executa `dist/index.js`.         |
| `npm run typecheck`        | Valida tipos.                    |
| `npm run lint`             | Executa ESLint.                  |
| `npm test`                 | Executa Vitest.                  |
| `npm run check`            | Executa typecheck, lint e build. |
| `npm run format`           | Formata com Prettier.            |
| `npm run cli -- --version` | Mostra a versão do Runner.       |
| `npm run loader:version`   | Mostra a versão do Loader.       |
| `npm run loader:doctor`    | Executa doctor do Loader.        |

## Validação antes de commit

```bash
npm run check
npm test
```

## Execução local rápida

```bash
npm run cli -- once --pipeline-mode check_only --log-format pretty
```

## Versionamento

Para release:

```bash
npm version minor --no-git-tag-version
npm run check
git add package.json package-lock.json
git commit -m "preparada versão 1.1.0"
git tag v1.1.0
git push origin main --tags
```

O workflow Docker Publish roda em tags `v*.*.*`.
