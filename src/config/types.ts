export type LogLevel =
  | "trace"
  | "debug"
  | "info"
  | "warning"
  | "error"
  | "fatal";

export type PipelineMode =
  | "check_only"
  | "download_only"
  | "download_extract"
  | "download_extract_validate"
  | "download_extract_validate_sanitize"
  | "load_only"
  | "materialize_only"
  | "full_import"
  | "full_sync";

export type SyncStrategy = "on_new_reference" | "always";

export type LogFormat = "json" | "pretty";

export type ReferenceMode = "latest" | "current" | "explicit";

export interface RunnerPaths {
  homeDir: string;
  configFile: string;
  secretsFile: string;
}

export interface RunnerOperationalConfig {
  version: 1;
  pipelineMode: PipelineMode;
  syncStrategy: SyncStrategy;
  dryRun: boolean;
  timezone: string;
  output: {
    logFormat: LogFormat;
  };
  schedule: {
    enabled: boolean;
    cron: string;
    runOnStart: boolean;
  };
  checkBeforePipeline: boolean;
  stateDir: string;
  loader: {
    bin: string;
    forwardOutput: boolean;
    commandTimeoutMs: number;
  };
  federalRevenue: {
    referenceMode: ReferenceMode;
    reference?: string;
    outputDir: string;
    retries: number;
    overwrite: boolean;
    forceLock: boolean;
    baseUrl?: string;
  };
  import: {
    inputDir?: string;
    dataset?: string;
    loadBatchSize: number;
    materializeBatchSize: number;
    verboseProgress: boolean;
  };
  webhook: {
    enabled: boolean;
    timeoutMs: number;
  };
}

export interface RunnerSecretsConfig {
  version: 1;
  postgresUrl?: string;
  webhookUrl?: string;
  webhookSecret?: string;
  federalRevenueShareToken?: string;
}

export interface RunnerConfig {
  nodeEnv: string;
  logLevel: LogLevel;
  serviceName: string;
  logFormat: LogFormat;
  configDir: string;
  configFile: string;
  secretsFile: string;
  loaderBin: string;
  pipelineMode: PipelineMode;
  syncStrategy: SyncStrategy;
  dryRun: boolean;
  timezone: string;
  scheduleEnabled: boolean;
  scheduleCron: string;
  runOnStart: boolean;
  checkBeforePipeline: boolean;
  stateDir: string;
  forwardLoaderOutput: boolean;
  commandTimeoutMs: number;
  federalRevenue: {
    referenceMode: ReferenceMode;
    reference?: string;
    outputDir: string;
    retries: number;
    overwrite: boolean;
    forceLock: boolean;
    baseUrl?: string;
    shareToken?: string;
  };
  import: {
    inputDir?: string;
    dataset?: string;
    loadBatchSize: number;
    materializeBatchSize: number;
    verboseProgress: boolean;
    postgresUrl?: string;
  };
  webhook: {
    enabled: boolean;
    url?: string;
    secret?: string;
    timeoutMs: number;
  };
}
