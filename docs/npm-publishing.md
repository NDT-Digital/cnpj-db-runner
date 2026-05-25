# Publicação npm e GitHub Packages

Este projeto pode ser publicado em dois registries:

- npm público: usado por usuários e instalações normais.
- GitHub Packages: usado como pacote privado vinculado ao repositório/organização.

## Pré-requisitos

No repositório do GitHub, configure:

- `NPM_TOKEN`: token do npmjs com permissão de publicação.

O GitHub Packages usa `secrets.GITHUB_TOKEN`, portanto não precisa de um token manual para publicar no registry do GitHub.

## Nome do pacote

Para publicar também no GitHub Packages, o pacote npm precisa ser escopado.

Recomendado:

```json
"name": "@ndt-digital/cnpj-db-runner"
```

Se a organização `@ndt-digital` não existir no npmjs, use o escopo disponível, por exemplo:

```json
"name": "@danielarndt0/cnpj-db-runner"
```

Nesse caso, ajuste também o `scope` do workflow `release-github-package.yml`.

## Campos recomendados no package.json

```json
{
  "name": "@ndt-digital/cnpj-db-runner",
  "version": "1.1.1",
  "private": false,
  "type": "module",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "bin": {
    "cnpj-db-runner": "./dist/index.js",
    "cdr": "./dist/index.js"
  },
  "files": [
    "dist",
    "README.md",
    "LICENSE",
    "docs"
  ],
  "engines": {
    "node": ">=20"
  },
  "license": "MIT"
}
```

Não defina `publishConfig.registry`, porque o projeto publica em dois registries diferentes. Os workflows definem o registry correto em cada publicação.

## Fluxo de release

1. Atualize o código.
2. Crie a tag:

```bash
git tag v1.1.1
git push origin v1.1.1
```

3. Crie a release no GitHub usando a tag.
4. Os workflows publicam:
   - pacote público no npmjs;
   - pacote privado no GitHub Packages;
   - imagem Docker no GHCR.

## Observação sobre GitHub Packages privado

Após a primeira publicação, confira a visibilidade do package no GitHub:

```txt
GitHub → Packages → cnpj-db-runner → Package settings → Visibility
```

Mantenha como privado, conforme a política do projeto.
