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
  const explicitReferenceMode = readString(env, 'FEDERAL_REVENUE_REFERENCE_MODE', 'latest') as ReferenceMode;
  const legacyCurrent = readBoolean(env, 'FEDERAL_REVENUE_CURRENT', false);
  const referenceMode = legacyCurrent ? 'current' : explicitReferenceMode;

  assertAllowed('RUNNER_PIPELINE_MODE', readString(env, 'RUNNER_PIPELINE_MODE', 'full_sync'), pipelineModes);
  assertAllowed('RUNNER_SYNC_STRATEGY', readString(env, 'RUNNER_SYNC_STRATEGY', 'on_new_reference'), syncStrategies);
  assertAllowed('FEDERAL_REVENUE_REFERENCE_MODE', referenceMode, referenceModes);
  assertAllowed('LOG_LEVEL', readString(env, 'LOG_LEVEL', 'info'), logLevels);

  const pipelineMode = readString(env, 'RUNNER_PIPELINE_MODE', 'full_sync') as PipelineMode;

  const config: RunnerConfig = {
    nodeEnv: readString(env, 'NODE_ENV', 'production'),
    logLevel: readString(env, 'LOG_LEVEL', 'info') as LogLevel,
    serviceName: 'cnpj-db-runner',
    loaderBin: readString(env, 'LOADER_BIN', 'cnpj-db-loader'),
    pipelineMode,
    syncStrategy: readString(env, 'RUNNER_SYNC_STRATEGY', 'on_new_reference') as SyncStrategy,
    dryRun: readBoolean(env, 'RUNNER_DRY_RUN', false),
    timezone: readString(env, 'RUNNER_TIMEZONE', 'America/Sao_Paulo'),
    scheduleEnabled: readBoolean(env, 'RUNNER_SCHEDULE_ENABLED', true),
    scheduleCron: readString(env, 'RUNNER_SCHEDULE_CRON', '0 3,9,15,21 * * *'),
    runOnStart: readBoolean(env, 'RUNNER_RUN_ON_START', false),
    checkBeforePipeline: readBoolean(env, 'RUNNER_CHECK_BEFORE_PIPELINE', true),
    stateDir: readString(env, 'RUNNER_STATE_DIR', '/data/runner'),
    forwardLoaderOutput: readBoolean(env, 'RUNNER_FORWARD_LOADER_OUTPUT', false),
    commandTimeoutMs: readInteger(env, 'RUNNER_COMMAND_TIMEOUT_MS', 0),
    federalRevenue: {
      referenceMode,
      reference: readOptionalString(env, 'FEDERAL_REVENUE_REFERENCE'),
      outputDir: readString(env, 'FEDERAL_REVENUE_OUTPUT_DIR', '/data/federal-revenue'),
      retries: readInteger(env, 'FEDERAL_REVENUE_RETRIES', 3),
      overwrite: readBoolean(env, 'FEDERAL_REVENUE_OVERWRITE', false),
      forceLock: readBoolean(env, 'FEDERAL_REVENUE_FORCE_LOCK', false),
      baseUrl: readOptionalString(env, 'FEDERAL_REVENUE_BASE_URL'),
      shareToken: readOptionalString(env, 'FEDERAL_REVENUE_SHARE_TOKEN'),
    },
    import: {
      inputDir: readOptionalString(env, 'IMPORT_INPUT_DIR'),
      dataset: readOptionalString(env, 'IMPORT_DATASET'),
      loadBatchSize: readInteger(env, 'IMPORT_LOAD_BATCH_SIZE', 500),
      materializeBatchSize: readInteger(env, 'IMPORT_MATERIALIZE_BATCH_SIZE', 50000),
      verboseProgress: readBoolean(env, 'IMPORT_VERBOSE_PROGRESS', false),
      postgresUrl: readOptionalString(env, 'POSTGRES_URL'),
    },
    webhook: {
      enabled: readBoolean(env, 'WEBHOOK_ENABLED', false),
      url: readOptionalString(env, 'WEBHOOK_URL'),
      secret: readOptionalString(env, 'WEBHOOK_SECRET'),
      timeoutMs: readInteger(env, 'WEBHOOK_TIMEOUT_MS', 10000),
    },
  };

  validateConfig(config);

  return config;
}

function validateConfig(config: RunnerConfig): void {
  if (config.federalRevenue.referenceMode === 'explicit' && !config.federalRevenue.reference) {
    throw new Error('FEDERAL_REVENUE_REFERENCE is required when FEDERAL_REVENUE_REFERENCE_MODE=explicit.');
  }

  if (config.webhook.enabled && !config.webhook.url) {
    throw new Error('WEBHOOK_URL is required when WEBHOOK_ENABLED=true.');
  }

  if (config.federalRevenue.retries < 0) {
    throw new Error('FEDERAL_REVENUE_RETRIES must be greater than or equal to 0.');
  }

  if (config.commandTimeoutMs < 0) {
    throw new Error('RUNNER_COMMAND_TIMEOUT_MS must be greater than or equal to 0.');
  }
}

function assertAllowed<T extends string>(name: string, value: string, allowed: Set<T>): asserts value is T {
  if (!allowed.has(value as T)) {
    throw new Error(`${name} has invalid value "${value}". Allowed values: ${Array.from(allowed).join(', ')}.`);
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
  return ['1', 'true', 'yes', 'y', 'on'].includes(value.trim().toLowerCase());
}

function readInteger(env: NodeJS.ProcessEnv, name: string, fallback: number): number {
  const value = env[name];
  if (value === undefined || value.trim() === '') return fallback;

  const parsed = Number.parseInt(value.trim(), 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`${name} must be a valid integer.`);
  }

  return parsed;
}
