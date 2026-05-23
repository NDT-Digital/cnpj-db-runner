import {
  readOperationalConfigSync,
  readSecretsConfigSync,
  resolveRunnerPaths,
} from "./files.js";
import { formatZodError, runtimeConfigSchema } from "./schema.js";
import type {
  LogFormat,
  LogLevel,
  PipelineMode,
  ReferenceMode,
  RunnerConfig,
  SyncStrategy,
} from "./types.js";
import { validateCronExpression } from "../scheduler/cron.js";

export function loadConfig(env: NodeJS.ProcessEnv = process.env): RunnerConfig {
  const paths = resolveRunnerPaths(env);
  const fileConfig = readOperationalConfigSync(paths);
  const secrets = readSecretsConfigSync(paths);

  const explicitReferenceMode = readString(
    env,
    "FEDERAL_REVENUE_REFERENCE_MODE",
    fileConfig.federalRevenue.referenceMode,
  ) as ReferenceMode;
  const legacyCurrent = readBoolean(env, "FEDERAL_REVENUE_CURRENT", false);
  const referenceMode = legacyCurrent ? "current" : explicitReferenceMode;

  const config: RunnerConfig = {
    nodeEnv: readString(env, "NODE_ENV", "production"),
    logLevel: readString(env, "LOG_LEVEL", "info") as LogLevel,
    serviceName: "cnpj-db-runner",
    logFormat: readString(
      env,
      "LOG_FORMAT",
      readString(env, "RUNNER_LOG_FORMAT", fileConfig.output.logFormat),
    ) as LogFormat,
    configDir: paths.homeDir,
    configFile: paths.configFile,
    secretsFile: paths.secretsFile,
    loaderBin: readString(env, "LOADER_BIN", fileConfig.loader.bin),
    pipelineMode: readString(
      env,
      "RUNNER_PIPELINE_MODE",
      fileConfig.pipelineMode,
    ) as PipelineMode,
    syncStrategy: readString(
      env,
      "RUNNER_SYNC_STRATEGY",
      fileConfig.syncStrategy,
    ) as SyncStrategy,
    dryRun: readBoolean(env, "RUNNER_DRY_RUN", fileConfig.dryRun),
    timezone: readString(env, "RUNNER_TIMEZONE", fileConfig.timezone),
    scheduleEnabled: readBoolean(
      env,
      "RUNNER_SCHEDULE_ENABLED",
      fileConfig.schedule.enabled,
    ),
    scheduleCron: readString(
      env,
      "RUNNER_SCHEDULE_CRON",
      fileConfig.schedule.cron,
    ),
    runOnStart: readBoolean(
      env,
      "RUNNER_RUN_ON_START",
      fileConfig.schedule.runOnStart,
    ),
    checkBeforePipeline: readBoolean(
      env,
      "RUNNER_CHECK_BEFORE_PIPELINE",
      fileConfig.checkBeforePipeline,
    ),
    stateDir: readString(env, "RUNNER_STATE_DIR", fileConfig.stateDir),
    forwardLoaderOutput: readBoolean(
      env,
      "RUNNER_FORWARD_LOADER_OUTPUT",
      fileConfig.loader.forwardOutput,
    ),
    commandTimeoutMs: readInteger(
      env,
      "RUNNER_COMMAND_TIMEOUT_MS",
      fileConfig.loader.commandTimeoutMs,
    ),
    federalRevenue: {
      referenceMode,
      reference:
        readOptionalString(env, "FEDERAL_REVENUE_REFERENCE") ??
        fileConfig.federalRevenue.reference,
      outputDir: readString(
        env,
        "FEDERAL_REVENUE_OUTPUT_DIR",
        fileConfig.federalRevenue.outputDir,
      ),
      retries: readInteger(
        env,
        "FEDERAL_REVENUE_RETRIES",
        fileConfig.federalRevenue.retries,
      ),
      overwrite: readBoolean(
        env,
        "FEDERAL_REVENUE_OVERWRITE",
        fileConfig.federalRevenue.overwrite,
      ),
      forceLock: readBoolean(
        env,
        "FEDERAL_REVENUE_FORCE_LOCK",
        fileConfig.federalRevenue.forceLock,
      ),
      baseUrl:
        readOptionalString(env, "FEDERAL_REVENUE_BASE_URL") ??
        fileConfig.federalRevenue.baseUrl,
      shareToken:
        readOptionalString(env, "FEDERAL_REVENUE_SHARE_TOKEN") ??
        secrets.federalRevenueShareToken,
    },
    import: {
      inputDir:
        readOptionalString(env, "IMPORT_INPUT_DIR") ??
        fileConfig.import.inputDir,
      dataset:
        readOptionalString(env, "IMPORT_DATASET") ?? fileConfig.import.dataset,
      loadBatchSize: readInteger(
        env,
        "IMPORT_LOAD_BATCH_SIZE",
        fileConfig.import.loadBatchSize,
      ),
      materializeBatchSize: readInteger(
        env,
        "IMPORT_MATERIALIZE_BATCH_SIZE",
        fileConfig.import.materializeBatchSize,
      ),
      verboseProgress: readBoolean(
        env,
        "IMPORT_VERBOSE_PROGRESS",
        fileConfig.import.verboseProgress,
      ),
      postgresUrl:
        readOptionalString(env, "POSTGRES_URL") ?? secrets.postgresUrl,
    },
    webhook: {
      enabled: readBoolean(env, "WEBHOOK_ENABLED", fileConfig.webhook.enabled),
      url: readOptionalString(env, "WEBHOOK_URL") ?? secrets.webhookUrl,
      secret:
        readOptionalString(env, "WEBHOOK_SECRET") ?? secrets.webhookSecret,
      timeoutMs: readInteger(
        env,
        "WEBHOOK_TIMEOUT_MS",
        fileConfig.webhook.timeoutMs,
      ),
    },
  };

  const parsed = runtimeConfigSchema.safeParse(config);
  if (!parsed.success) {
    throw new Error(`Configuração inválida: ${formatZodError(parsed.error)}`);
  }

  if (!validateCronExpression(parsed.data.scheduleCron)) {
    throw new Error(
      `Configuração inválida: schedule.cron possui expressão cron inválida "${parsed.data.scheduleCron}".`,
    );
  }

  return parsed.data;
}

function readString(
  env: NodeJS.ProcessEnv,
  name: string,
  fallback: string,
): string {
  const value = env[name];
  if (value === undefined || value.trim() === "") return fallback;
  return value.trim();
}

function readOptionalString(
  env: NodeJS.ProcessEnv,
  name: string,
): string | undefined {
  const value = env[name];
  if (value === undefined || value.trim() === "") return undefined;
  return value.trim();
}

function readBoolean(
  env: NodeJS.ProcessEnv,
  name: string,
  fallback: boolean,
): boolean {
  const value = env[name];
  if (value === undefined || value.trim() === "") return fallback;

  const normalized = value.trim().toLowerCase();
  if (["1", "true", "yes", "y", "on", "sim"].includes(normalized)) return true;
  if (["0", "false", "no", "n", "off", "nao", "não"].includes(normalized))
    return false;

  throw new Error(`${name} deve ser booleano. Use true ou false.`);
}

function readInteger(
  env: NodeJS.ProcessEnv,
  name: string,
  fallback: number,
): number {
  const value = env[name];
  if (value === undefined || value.trim() === "") return fallback;

  const parsed = Number.parseInt(value.trim(), 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`${name} deve ser um inteiro válido.`);
  }

  return parsed;
}
