import {
  readOperationalConfigSync,
  readSecretsConfigSync,
  resolveRunnerPaths,
} from './files.js';
import type { LogLevel, PipelineMode, ReferenceMode, RunnerConfig, SyncStrategy } from './types.js';

const pipelineModes = new Set<PipelineMode>([
  'check_only',
  'download_only',
  'download_extract',
  'download_extract_validate',
  'download_extract_validate_sanitize',
  'load_only',
  'materialize_only',
  'full_import',
  'full_sync',
]);

const referenceModes = new Set<ReferenceMode>(['latest', 'current', 'explicit']);
const syncStrategies = new Set<SyncStrategy>(['on_new_reference', 'always']);
const logLevels = new Set<LogLevel>(['trace', 'debug', 'info', 'warning', 'error', 'fatal']);

export function loadConfig(env: NodeJS.ProcessEnv = process.env): RunnerConfig {
  const paths = resolveRunnerPaths(env);
  const fileConfig = readOperationalConfigSync(paths);
  const secrets = readSecretsConfigSync(paths);

  const explicitReferenceMode = readString(env, 'FEDERAL_REVENUE_REFERENCE_MODE', fileConfig.federalRevenue.referenceMode) as ReferenceMode;
  const legacyCurrent = readBoolean(env, 'FEDERAL_REVENUE_CURRENT', false);
  const referenceMode = legacyCurrent ? 'current' : explicitReferenceMode;

  const pipelineMode = readString(env, 'RUNNER_PIPELINE_MODE', fileConfig.pipelineMode) as PipelineMode;
  const syncStrategy = readString(env, 'RUNNER_SYNC_STRATEGY', fileConfig.syncStrategy) as SyncStrategy;
  const logLevel = readString(env, 'LOG_LEVEL', 'info') as LogLevel;

  assertAllowed('RUNNER_PIPELINE_MODE', pipelineMode, pipelineModes);
  assertAllowed('RUNNER_SYNC_STRATEGY', syncStrategy, syncStrategies);
  assertAllowed('FEDERAL_REVENUE_REFERENCE_MODE', referenceMode, referenceModes);
  assertAllowed('LOG_LEVEL', logLevel, logLevels);

  const config: RunnerConfig = {
    nodeEnv: readString(env, 'NODE_ENV', 'production'),
    logLevel,
    serviceName: 'cnpj-db-runner',
    configDir: paths.homeDir,
    configFile: paths.configFile,
    secretsFile: paths.secretsFile,
    loaderBin: readString(env, 'LOADER_BIN', fileConfig.loader.bin),
    pipelineMode,
    syncStrategy,
    dryRun: readBoolean(env, 'RUNNER_DRY_RUN', fileConfig.dryRun),
    timezone: readString(env, 'RUNNER_TIMEZONE', fileConfig.timezone),
    scheduleEnabled: readBoolean(env, 'RUNNER_SCHEDULE_ENABLED', fileConfig.schedule.enabled),
    scheduleCron: readString(env, 'RUNNER_SCHEDULE_CRON', fileConfig.schedule.cron),
    runOnStart: readBoolean(env, 'RUNNER_RUN_ON_START', fileConfig.schedule.runOnStart),
    checkBeforePipeline: readBoolean(env, 'RUNNER_CHECK_BEFORE_PIPELINE', fileConfig.checkBeforePipeline),
    stateDir: readString(env, 'RUNNER_STATE_DIR', fileConfig.stateDir),
    forwardLoaderOutput: readBoolean(env, 'RUNNER_FORWARD_LOADER_OUTPUT', fileConfig.loader.forwardOutput),
    commandTimeoutMs: readInteger(env, 'RUNNER_COMMAND_TIMEOUT_MS', fileConfig.loader.commandTimeoutMs),
    federalRevenue: {
      referenceMode,
      reference: readOptionalString(env, 'FEDERAL_REVENUE_REFERENCE') ?? fileConfig.federalRevenue.reference,
      outputDir: readString(env, 'FEDERAL_REVENUE_OUTPUT_DIR', fileConfig.federalRevenue.outputDir),
      retries: readInteger(env, 'FEDERAL_REVENUE_RETRIES', fileConfig.federalRevenue.retries),
      overwrite: readBoolean(env, 'FEDERAL_REVENUE_OVERWRITE', fileConfig.federalRevenue.overwrite),
      forceLock: readBoolean(env, 'FEDERAL_REVENUE_FORCE_LOCK', fileConfig.federalRevenue.forceLock),
      baseUrl: readOptionalString(env, 'FEDERAL_REVENUE_BASE_URL') ?? fileConfig.federalRevenue.baseUrl,
      shareToken: readOptionalString(env, 'FEDERAL_REVENUE_SHARE_TOKEN') ?? secrets.federalRevenueShareToken,
    },
    import: {
      inputDir: readOptionalString(env, 'IMPORT_INPUT_DIR') ?? fileConfig.import.inputDir,
      dataset: readOptionalString(env, 'IMPORT_DATASET') ?? fileConfig.import.dataset,
      loadBatchSize: readInteger(env, 'IMPORT_LOAD_BATCH_SIZE', fileConfig.import.loadBatchSize),
      materializeBatchSize: readInteger(env, 'IMPORT_MATERIALIZE_BATCH_SIZE', fileConfig.import.materializeBatchSize),
      verboseProgress: readBoolean(env, 'IMPORT_VERBOSE_PROGRESS', fileConfig.import.verboseProgress),
      postgresUrl: readOptionalString(env, 'POSTGRES_URL') ?? secrets.postgresUrl,
    },
    webhook: {
      enabled: readBoolean(env, 'WEBHOOK_ENABLED', fileConfig.webhook.enabled),
      url: readOptionalString(env, 'WEBHOOK_URL') ?? secrets.webhookUrl,
      secret: readOptionalString(env, 'WEBHOOK_SECRET') ?? secrets.webhookSecret,
      timeoutMs: readInteger(env, 'WEBHOOK_TIMEOUT_MS', fileConfig.webhook.timeoutMs),
    },
  };

  validateConfig(config);

  return config;
}

function validateConfig(config: RunnerConfig): void {
  if (config.federalRevenue.referenceMode === 'explicit' && !config.federalRevenue.reference) {
    throw new Error('Configure federalRevenue.reference quando federalRevenue.referenceMode=explicit.');
  }

  if (config.webhook.enabled && !config.webhook.url) {
    throw new Error('Configure WEBHOOK_URL no .env ou webhookUrl no secrets.json quando webhook.enabled=true.');
  }

  if (config.federalRevenue.retries < 0) {
    throw new Error('federalRevenue.retries deve ser maior ou igual a 0.');
  }

  if (config.commandTimeoutMs < 0) {
    throw new Error('loader.commandTimeoutMs deve ser maior ou igual a 0.');
  }
}

function assertAllowed<T extends string>(name: string, value: string, allowed: Set<T>): asserts value is T {
  if (!allowed.has(value as T)) {
    throw new Error(`${name} possui valor inválido "${value}". Valores aceitos: ${Array.from(allowed).join(', ')}.`);
  }
}

function readString(env: NodeJS.ProcessEnv, name: string, fallback: string): string {
  const value = env[name];
  if (value === undefined || value.trim() === '') return fallback;
  return value.trim();
}

function readOptionalString(env: NodeJS.ProcessEnv, name: string): string | undefined {
  const value = env[name];
  if (value === undefined || value.trim() === '') return undefined;
  return value.trim();
}

function readBoolean(env: NodeJS.ProcessEnv, name: string, fallback: boolean): boolean {
  const value = env[name];
  if (value === undefined || value.trim() === '') return fallback;
  return ['1', 'true', 'yes', 'y', 'on', 'sim'].includes(value.trim().toLowerCase());
}

function readInteger(env: NodeJS.ProcessEnv, name: string, fallback: number): number {
  const value = env[name];
  if (value === undefined || value.trim() === '') return fallback;

  const parsed = Number.parseInt(value.trim(), 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`${name} deve ser um inteiro válido.`);
  }

  return parsed;
}
