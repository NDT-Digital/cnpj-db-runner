#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const projectRoot = process.cwd();
const envFiles = [".env.npm", ".env.local", ".env"];

for (const fileName of envFiles) {
  const filePath = path.join(projectRoot, fileName);
  if (existsSync(filePath)) loadEnvFile(filePath);
}

const token =
  process.env.GITHUB_PACKAGES_TOKEN ||
  process.env.NPM_TOKEN ||
  process.env.GH_PACKAGES_TOKEN;

if (!token || !token.trim()) {
  console.error(
    [
      "Token do GitHub Packages não encontrado.",
      "",
      "Informe uma das variáveis abaixo em .env.npm, .env.local, .env ou no ambiente:",
      "  GITHUB_PACKAGES_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx",
      "  NPM_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx",
      "  GH_PACKAGES_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx",
      "",
      "Depois execute novamente:",
      "  npm run npmrc:setup",
    ].join("\n"),
  );
  process.exit(1);
}

const npmrcPath = path.join(projectRoot, ".npmrc");
const npmrc = [
  "registry=https://registry.npmjs.org/",
  "@danielarndt0:registry=https://npm.pkg.github.com",
  `//npm.pkg.github.com/:_authToken=${token.trim()}`,
  "",
].join("\n");

writeFileSync(npmrcPath, npmrc, { encoding: "utf8", mode: 0o600 });
console.log(`Arquivo .npmrc local criado em: ${npmrcPath}`);
console.log(
  "Esse arquivo é ignorado pelo Git e mantém a autenticação apenas neste projeto.",
);

function loadEnvFile(filePath) {
  const raw = readFileSync(filePath, "utf8");

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex <= 0) continue;

    const key = trimmed.slice(0, separatorIndex).trim();
    let value = trimmed.slice(separatorIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!(key in process.env)) process.env[key] = value;
  }
}
