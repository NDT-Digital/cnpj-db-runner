import { existsSync, readFileSync } from "node:fs";
import { chmod, mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  formatZodError,
  operationalConfigSchema,
  secretsConfigSchema,
} from "./schema.js";
import type {
  RunnerOperationalConfig,
  RunnerPaths,
  RunnerSecretsConfig,
} from "./types.js";

export const configFileName = "config.json";
export const secretsFileName = "secrets.json";

const configValueTypes = {
  pipelineMode: "string",
  syncStrategy: "string",
  dryRun: "boolean",
  timezone: "string",
  "output.logFormat": "string",
  "schedule.enabled": "boolean",
  "schedule.cron": "string",
  "schedule.runOnStart": "boolean",
  checkBeforePipeline: "boolean",
  stateDir: "string",
  "loader.bin": "string",
  "loader.forwardOutput": "boolean",
  "loader.commandTimeoutMs": "integer",
  "federalRevenue.referenceMode": "string",
  "federalRevenue.reference": "optionalString",
  "federalRevenue.outputDir": "string",
  "federalRevenue.retries": "integer",
  "federalRevenue.overwrite": "boolean",
  "federalRevenue.forceLock": "boolean",
  "federalRevenue.baseUrl": "optionalString",
  "import.inputDir": "optionalString",
  "import.dataset": "optionalString",
  "import.loadBatchSize": "integer",
  "import.materializeBatchSize": "integer",
  "import.verboseProgress": "boolean",
  "webhook.enabled": "boolean",
  "webhook.timeoutMs": "integer",
} as const;

const secretValueTypes = {
  postgresUrl: "optionalString",
  webhookUrl: "optionalString",
  webhookSecret: "optionalString",
  federalRevenueShareToken: "optionalString",
} as const;

export type ConfigKey = keyof typeof configValueTypes;
export type SecretKey = keyof typeof secretValueTypes;

export function resolveRunnerPaths(
  env: NodeJS.ProcessEnv = process.env,
): RunnerPaths {
  const homeDir = normalizePath(
    env.CNPJ_DB_RUNNER_HOME ||
      env.RUNNER_CONFIG_DIR ||
      path.join(os.homedir(), ".cnpj-db-runner"),
  );

  return {
    homeDir,
    configFile: normalizePath(
      env.CNPJ_DB_RUNNER_CONFIG_FILE || path.join(homeDir, configFileName),
    ),
    secretsFile: normalizePath(
      env.CNPJ_DB_RUNNER_SECRETS_FILE || path.join(homeDir, secretsFileName),
    ),
  };
}

export function createDefaultOperationalConfig(
  homeDir: string,
): RunnerOperationalConfig {
  return {
    version: 1,
    pipelineMode: "full_sync",
    syncStrategy: "on_new_reference",
    dryRun: false,
    timezone: "America/Sao_Paulo",
    output: {
      logFormat: "json",
    },
    schedule: {
      enabled: true,
      cron: "0 3,9,15,21 * * *",
      runOnStart: false,
    },
    checkBeforePipeline: true,
    stateDir: homeDir,
    loader: {
      bin: "cnpj-db-loader",
      forwardOutput: false,
      commandTimeoutMs: 0,
    },
    federalRevenue: {
      referenceMode: "latest",
      outputDir: "/data/federal-revenue",
      retries: 3,
      overwrite: false,
      forceLock: false,
    },
    import: {
      loadBatchSize: 500,
      materializeBatchSize: 50000,
      verboseProgress: false,
    },
    webhook: {
      enabled: false,
      timeoutMs: 10000,
    },
  };
}

export function createEmptySecretsConfig(): RunnerSecretsConfig {
  return { version: 1 };
}

export function readOperationalConfigSync(
  paths: RunnerPaths,
): RunnerOperationalConfig {
  const defaults = createDefaultOperationalConfig(paths.homeDir);
  const raw = readJsonFileSync(paths.configFile);
  return parseOperationalConfig(deepMerge(defaults, raw ?? {}));
}

export function readSecretsConfigSync(paths: RunnerPaths): RunnerSecretsConfig {
  const raw = readJsonFileSync(paths.secretsFile);
  return parseSecretsConfig(deepMerge(createEmptySecretsConfig(), raw ?? {}));
}

export async function readOperationalConfig(
  paths: RunnerPaths,
): Promise<RunnerOperationalConfig> {
  const defaults = createDefaultOperationalConfig(paths.homeDir);
  const raw = await readJsonFile(paths.configFile);
  return parseOperationalConfig(deepMerge(defaults, raw ?? {}));
}

export async function readSecretsConfig(
  paths: RunnerPaths,
): Promise<RunnerSecretsConfig> {
  const raw = await readJsonFile(paths.secretsFile);
  return parseSecretsConfig(deepMerge(createEmptySecretsConfig(), raw ?? {}));
}

export async function initConfigFile(
  paths: RunnerPaths,
  force: boolean,
): Promise<"created" | "kept" | "overwritten"> {
  if (existsSync(paths.configFile) && !force) return "kept";

  const status = existsSync(paths.configFile) ? "overwritten" : "created";
  await writeOperationalConfig(
    paths,
    createDefaultOperationalConfig(paths.homeDir),
  );
  return status;
}

export async function initSecretsFile(
  paths: RunnerPaths,
  force: boolean,
): Promise<"created" | "kept" | "overwritten"> {
  if (existsSync(paths.secretsFile) && !force) return "kept";

  const status = existsSync(paths.secretsFile) ? "overwritten" : "created";
  await writeSecretsConfig(paths, createEmptySecretsConfig());
  return status;
}

export async function writeOperationalConfig(
  paths: RunnerPaths,
  config: RunnerOperationalConfig,
): Promise<void> {
  const parsed = parseOperationalConfig(config);
  await mkdir(path.dirname(paths.configFile), { recursive: true });
  await writeFile(
    paths.configFile,
    `${JSON.stringify(parsed, null, 2)}\n`,
    "utf8",
  );
}

export async function writeSecretsConfig(
  paths: RunnerPaths,
  secrets: RunnerSecretsConfig,
): Promise<void> {
  const parsed = parseSecretsConfig(secrets);
  await mkdir(path.dirname(paths.secretsFile), { recursive: true });
  await writeFile(paths.secretsFile, `${JSON.stringify(parsed, null, 2)}\n`, {
    encoding: "utf8",
    mode: 0o600,
  });
  await chmod(paths.secretsFile, 0o600).catch(() => undefined);
}

export async function setConfigValue(
  paths: RunnerPaths,
  key: string,
  rawValue: string,
): Promise<RunnerOperationalConfig> {
  assertConfigKey(key);
  const config = await readOperationalConfig(paths);
  setNestedValue(
    config as unknown as Record<string, unknown>,
    key,
    parseTypedValue(rawValue, configValueTypes[key]),
  );
  await writeOperationalConfig(paths, config);
  return config;
}

export async function unsetConfigValue(
  paths: RunnerPaths,
  key: string,
): Promise<RunnerOperationalConfig> {
  assertConfigKey(key);
  const config = await readOperationalConfig(paths);
  deleteNestedValue(config as unknown as Record<string, unknown>, key);
  await writeOperationalConfig(paths, config);
  return config;
}

export async function setSecretValue(
  paths: RunnerPaths,
  key: string,
  rawValue: string,
): Promise<RunnerSecretsConfig> {
  assertSecretKey(key);
  const secrets = await readSecretsConfig(paths);
  setNestedValue(
    secrets as unknown as Record<string, unknown>,
    key,
    parseTypedValue(rawValue, secretValueTypes[key]),
  );
  await writeSecretsConfig(paths, secrets);
  return secrets;
}

export async function unsetSecretValue(
  paths: RunnerPaths,
  key: string,
): Promise<RunnerSecretsConfig> {
  assertSecretKey(key);
  const secrets = await readSecretsConfig(paths);
  deleteNestedValue(secrets as unknown as Record<string, unknown>, key);
  await writeSecretsConfig(paths, secrets);
  return secrets;
}

export function listConfigKeys(): string[] {
  return Object.keys(configValueTypes).sort();
}

export function listSecretKeys(): string[] {
  return Object.keys(secretValueTypes).sort();
}

function parseOperationalConfig(value: unknown): RunnerOperationalConfig {
  const parsed = operationalConfigSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`config.json inválido: ${formatZodError(parsed.error)}`);
  }
  return parsed.data;
}

function parseSecretsConfig(value: unknown): RunnerSecretsConfig {
  const parsed = secretsConfigSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`secrets.json inválido: ${formatZodError(parsed.error)}`);
  }
  return parsed.data;
}

function normalizePath(value: string): string {
  if (value.startsWith("~")) return path.join(os.homedir(), value.slice(1));
  return path.resolve(value);
}

function readJsonFileSync(
  filePath: string,
): Record<string, unknown> | undefined {
  if (!existsSync(filePath)) return undefined;

  const raw = readFileSync(filePath, "utf8");
  if (!raw.trim()) return undefined;
  return JSON.parse(raw) as Record<string, unknown>;
}

async function readJsonFile(
  filePath: string,
): Promise<Record<string, unknown> | undefined> {
  try {
    const raw = await readFile(filePath, "utf8");
    if (!raw.trim()) return undefined;
    return JSON.parse(raw) as Record<string, unknown>;
  } catch (error) {
    if (isNotFoundError(error)) return undefined;
    throw error;
  }
}

function deepMerge(base: unknown, override: unknown): unknown {
  if (Array.isArray(base) || Array.isArray(override)) return override ?? base;

  if (isPlainObject(base) && isPlainObject(override)) {
    const output: Record<string, unknown> = { ...base };

    for (const [key, value] of Object.entries(override)) {
      if (value === undefined) continue;
      output[key] = key in output ? deepMerge(output[key], value) : value;
    }

    return output;
  }

  return override ?? base;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function assertConfigKey(key: string): asserts key is ConfigKey {
  if (!(key in configValueTypes)) {
    throw new Error(
      `Configuração desconhecida "${key}". Chaves aceitas: ${listConfigKeys().join(", ")}.`,
    );
  }
}

function assertSecretKey(key: string): asserts key is SecretKey {
  if (!(key in secretValueTypes)) {
    throw new Error(
      `Segredo desconhecido "${key}". Chaves aceitas: ${listSecretKeys().join(", ")}.`,
    );
  }
}

function parseTypedValue(
  value: string,
  type: "string" | "optionalString" | "boolean" | "integer",
): string | boolean | number | undefined {
  if (type === "boolean") return parseBoolean(value);
  if (type === "integer") return parseInteger(value);
  if (type === "optionalString")
    return value.trim() === "" ? undefined : value.trim();
  return value.trim();
}

function parseBoolean(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  if (["1", "true", "yes", "y", "on", "sim"].includes(normalized)) return true;
  if (["0", "false", "no", "n", "off", "nao", "não"].includes(normalized))
    return false;
  throw new Error(`Valor booleano inválido "${value}". Use true ou false.`);
}

function parseInteger(value: string): number {
  const parsed = Number.parseInt(value.trim(), 10);
  if (Number.isNaN(parsed))
    throw new Error(`Valor inteiro inválido "${value}".`);
  return parsed;
}

function setNestedValue(
  target: Record<string, unknown>,
  key: string,
  value: unknown,
): void {
  const parts = key.split(".");
  let current = target;

  for (const part of parts.slice(0, -1)) {
    const existing = current[part];
    if (!isPlainObject(existing)) current[part] = {};
    current = current[part] as Record<string, unknown>;
  }

  const finalKey = parts.at(-1);
  if (!finalKey) throw new Error("Chave inválida.");

  if (value === undefined) {
    delete current[finalKey];
    return;
  }

  current[finalKey] = value;
}

function deleteNestedValue(target: Record<string, unknown>, key: string): void {
  const parts = key.split(".");
  let current = target;

  for (const part of parts.slice(0, -1)) {
    const existing = current[part];
    if (!isPlainObject(existing)) return;
    current = existing;
  }

  const finalKey = parts.at(-1);
  if (finalKey) delete current[finalKey];
}

function isNotFoundError(error: unknown): boolean {
  return Boolean(
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "ENOENT",
  );
}
