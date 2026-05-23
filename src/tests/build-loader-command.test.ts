import { describe, expect, it } from "vitest";
import type { RunnerConfig } from "../config/types.js";
import { buildFullSyncCommand } from "../loader/build-loader-command.js";

const baseConfig: RunnerConfig = {
  nodeEnv: "test",
  logLevel: "info",
  serviceName: "cnpj-db-runner",
  configDir: "/tmp/.cnpj-db-runner",
  configFile: "/tmp/.cnpj-db-runner/config.json",
  secretsFile: "/tmp/.cnpj-db-runner/secrets.json",
  loaderBin: "cnpj-db-loader",
  pipelineMode: "full_sync",
  syncStrategy: "on_new_reference",
  dryRun: false,
  timezone: "America/Sao_Paulo",
  scheduleEnabled: true,
  scheduleCron: "0 3,9,15,21 * * *",
  runOnStart: false,
  checkBeforePipeline: true,
  stateDir: "/data/runner",
  forwardLoaderOutput: false,
  commandTimeoutMs: 0,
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
    postgresUrl: "postgres://postgres:postgres@postgres:5432/cnpj",
  },
  webhook: {
    enabled: false,
    timeoutMs: 10000,
  },
};

describe("buildFullSyncCommand", () => {
  it("builds the production sync command with force flag", () => {
    const command = buildFullSyncCommand(baseConfig, "2026-05");

    expect(command.command).toBe("cnpj-db-loader");
    expect(command.args).toContain("sync");
    expect(command.args).toContain("2026-05");
    expect(command.args).toContain("--output");
    expect(command.args).toContain("/data/federal-revenue");
    expect(command.args).toContain("--db-url");
    expect(command.args).toContain("-f");
  });
});
