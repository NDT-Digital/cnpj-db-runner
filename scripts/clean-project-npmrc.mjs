#!/usr/bin/env node
import { existsSync, rmSync } from "node:fs";
import path from "node:path";

const npmrcPath = path.join(process.cwd(), ".npmrc");

if (!existsSync(npmrcPath)) {
  console.log("Nenhum .npmrc local encontrado neste projeto.");
  process.exit(0);
}

rmSync(npmrcPath, { force: true });
console.log(`Arquivo .npmrc local removido: ${npmrcPath}`);
