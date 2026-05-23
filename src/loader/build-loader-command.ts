import path from "node:path";
import type { RunnerConfig } from "../config/types.js";
import type { LoaderCommandPlan } from "./types.js";

export function buildCheckCommand(config: RunnerConfig): LoaderCommandPlan {
  return {
    stage: "federal_revenue_check",
    command: config.loaderBin,
    args: [
      "federal-revenue",
      "check",
      ...buildReferenceArgs(config),
      ...buildFederalRevenueSharedArgs(config),
    ],
  };
}

export function buildDoctorCommand(config: RunnerConfig): LoaderCommandPlan {
  const args = ["doctor"];

  if (config.federalRevenue.outputDir)
    args.push("--input", config.federalRevenue.outputDir);
  if (config.import.postgresUrl)
    args.push("--db-url", config.import.postgresUrl);

  return {
    stage: "doctor",
    command: config.loaderBin,
    args,
  };
}

export function buildPipelineCommands(
  config: RunnerConfig,
  resolvedReference?: string,
): LoaderCommandPlan[] {
  const reference = resolvedReference ?? config.federalRevenue.reference;

  switch (config.pipelineMode) {
    case "check_only":
      return [buildCheckCommand(config)];
    case "download_only":
      return [buildDownloadCommand(config, reference)];
    case "download_extract":
      assertReference(config.pipelineMode, reference);
      return [
        buildDownloadCommand(config, reference),
        buildExtractCommand(config, reference),
      ];
    case "download_extract_validate":
      assertReference(config.pipelineMode, reference);
      return [
        buildDownloadCommand(config, reference),
        buildExtractCommand(config, reference),
        buildValidateCommand(config, reference),
      ];
    case "download_extract_validate_sanitize":
      assertReference(config.pipelineMode, reference);
      return [
        buildDownloadCommand(config, reference),
        buildExtractCommand(config, reference),
        buildValidateCommand(config, reference),
        buildSanitizeCommand(config, reference),
      ];
    case "load_only":
      assertReference(config.pipelineMode, reference);
      return [
        buildDownloadCommand(config, reference),
        buildExtractCommand(config, reference),
        buildValidateCommand(config, reference),
        buildSanitizeCommand(config, reference),
        buildImportLoadCommand(config, getSanitizedPath(config, reference)),
      ];
    case "materialize_only":
      return [
        buildImportMaterializeCommand(
          config,
          getImportInputPath(config, reference),
        ),
      ];
    case "full_import":
      return [
        buildFullImportCommand(config, getImportInputPath(config, reference)),
      ];
    case "full_sync":
      return [buildFullSyncCommand(config, reference)];
  }
}

export function buildFullSyncCommand(
  config: RunnerConfig,
  reference?: string,
): LoaderCommandPlan {
  const args = [
    "federal-revenue",
    "sync",
    ...buildReferenceArgs(config, reference),
    ...buildFederalRevenueSharedArgs(config),
    "--output",
    config.federalRevenue.outputDir,
    "--retries",
    String(config.federalRevenue.retries),
  ];

  if (config.federalRevenue.overwrite) args.push("--overwrite");
  if (config.import.postgresUrl)
    args.push("--db-url", config.import.postgresUrl);
  if (config.import.dataset) args.push("--dataset", config.import.dataset);
  if (config.import.loadBatchSize)
    args.push("--load-batch-size", String(config.import.loadBatchSize));
  if (config.import.materializeBatchSize)
    args.push(
      "--materialize-batch-size",
      String(config.import.materializeBatchSize),
    );
  if (config.import.verboseProgress) args.push("--verbose-progress");
  if (config.federalRevenue.forceLock) args.push("--force-lock");

  args.push("-f");

  return {
    stage: "federal_revenue_sync",
    command: config.loaderBin,
    args,
  };
}

function buildDownloadCommand(
  config: RunnerConfig,
  reference?: string,
): LoaderCommandPlan {
  return {
    stage: "federal_revenue_download",
    command: config.loaderBin,
    args: [
      "federal-revenue",
      "download",
      ...buildReferenceArgs(config, reference),
      ...buildFederalRevenueSharedArgs(config),
      "--output",
      config.federalRevenue.outputDir,
      "--retries",
      String(config.federalRevenue.retries),
      ...(config.federalRevenue.overwrite ? ["--overwrite"] : []),
      "-f",
    ],
  };
}

function buildExtractCommand(
  config: RunnerConfig,
  reference: string,
): LoaderCommandPlan {
  return {
    stage: "extract",
    command: config.loaderBin,
    args: [
      "extract",
      getReferenceRootPath(config, reference),
      "--output",
      getExtractedPath(config, reference),
    ],
  };
}

function buildValidateCommand(
  config: RunnerConfig,
  reference: string,
): LoaderCommandPlan {
  return {
    stage: "validate",
    command: config.loaderBin,
    args: ["validate", getExtractedPath(config, reference)],
  };
}

function buildSanitizeCommand(
  config: RunnerConfig,
  reference: string,
): LoaderCommandPlan {
  const args = [
    "sanitize",
    getExtractedPath(config, reference),
    "--output",
    getSanitizedPath(config, reference),
  ];

  if (config.import.dataset) args.push("--dataset", config.import.dataset);
  args.push("-f");

  return {
    stage: "sanitize",
    command: config.loaderBin,
    args,
  };
}

function buildImportLoadCommand(
  config: RunnerConfig,
  input: string,
): LoaderCommandPlan {
  return {
    stage: "import_load",
    command: config.loaderBin,
    args: ["import", "load", input, ...buildImportArgs(config), "-f"],
  };
}

function buildImportMaterializeCommand(
  config: RunnerConfig,
  input: string,
): LoaderCommandPlan {
  return {
    stage: "import_materialize",
    command: config.loaderBin,
    args: ["import", "materialize", input, ...buildImportArgs(config), "-f"],
  };
}

function buildFullImportCommand(
  config: RunnerConfig,
  input: string,
): LoaderCommandPlan {
  return {
    stage: "import",
    command: config.loaderBin,
    args: ["import", input, ...buildImportArgs(config), "-f"],
  };
}

function buildImportArgs(config: RunnerConfig): string[] {
  const args: string[] = [];

  if (config.import.postgresUrl)
    args.push("--db-url", config.import.postgresUrl);
  if (config.import.dataset) args.push("--dataset", config.import.dataset);
  if (config.import.loadBatchSize)
    args.push("--load-batch-size", String(config.import.loadBatchSize));
  if (config.import.materializeBatchSize)
    args.push(
      "--materialize-batch-size",
      String(config.import.materializeBatchSize),
    );
  if (config.import.verboseProgress) args.push("--verbose-progress");

  return args;
}

function buildFederalRevenueSharedArgs(config: RunnerConfig): string[] {
  const args: string[] = [];

  if (config.federalRevenue.baseUrl)
    args.push("--base-url", config.federalRevenue.baseUrl);
  if (config.federalRevenue.shareToken)
    args.push("--share-token", config.federalRevenue.shareToken);

  return args;
}

function buildReferenceArgs(
  config: RunnerConfig,
  resolvedReference?: string,
): string[] {
  if (resolvedReference) return [resolvedReference];

  if (config.federalRevenue.referenceMode === "explicit") {
    return config.federalRevenue.reference
      ? [config.federalRevenue.reference]
      : [];
  }

  if (config.federalRevenue.referenceMode === "current") {
    return ["--current"];
  }

  return [];
}

function getReferenceRootPath(config: RunnerConfig, reference: string): string {
  return path.posix.join(config.federalRevenue.outputDir, reference);
}

function getExtractedPath(config: RunnerConfig, reference: string): string {
  return path.posix.join(getReferenceRootPath(config, reference), "extracted");
}

function getSanitizedPath(config: RunnerConfig, reference: string): string {
  return path.posix.join(getReferenceRootPath(config, reference), "sanitized");
}

function getImportInputPath(config: RunnerConfig, reference?: string): string {
  if (config.import.inputDir) return config.import.inputDir;
  if (reference) return getSanitizedPath(config, reference);

  throw new Error(
    "Configure import.inputDir quando nenhuma referência puder ser resolvida para este modo de pipeline.",
  );
}

function assertReference(
  mode: string,
  reference?: string,
): asserts reference is string {
  if (!reference) {
    throw new Error(
      `O modo de pipeline ${mode} exige uma referência da Receita Federal resolvida. Execute um check antes ou configure federalRevenue.referenceMode=explicit.`,
    );
  }
}
