import { z } from "zod";

export const logLevelSchema = z.enum([
  "trace",
  "debug",
  "info",
  "warning",
  "error",
  "fatal",
]);

export const pipelineModeSchema = z.enum([
  "check_only",
  "download_only",
  "download_extract",
  "download_extract_validate",
  "download_extract_validate_sanitize",
  "load_only",
  "materialize_only",
  "full_import",
  "full_sync",
]);

export const syncStrategySchema = z.enum(["on_new_reference", "always"]);
export const logFormatSchema = z.enum(["json", "pretty"]);
export const referenceModeSchema = z.enum(["latest", "current", "explicit"]);

const optionalTrimmedStringSchema = z
  .string()
  .trim()
  .transform((value) => (value === "" ? undefined : value))
  .optional();

export const operationalConfigSchema = z.object({
  version: z.literal(1),
  pipelineMode: pipelineModeSchema,
  syncStrategy: syncStrategySchema,
  dryRun: z.boolean(),
  timezone: z.string().trim().min(1),
  output: z.object({
    logFormat: logFormatSchema,
  }),
  schedule: z.object({
    enabled: z.boolean(),
    cron: z.string().trim().min(1),
    runOnStart: z.boolean(),
  }),
  checkBeforePipeline: z.boolean(),
  stateDir: z.string().trim().min(1),
  loader: z.object({
    bin: z.string().trim().min(1),
    forwardOutput: z.boolean(),
    commandTimeoutMs: z.number().int().min(0),
  }),
  federalRevenue: z.object({
    referenceMode: referenceModeSchema,
    reference: optionalTrimmedStringSchema,
    outputDir: z.string().trim().min(1),
    retries: z.number().int().min(0),
    overwrite: z.boolean(),
    forceLock: z.boolean(),
    baseUrl: optionalTrimmedStringSchema,
  }),
  import: z.object({
    inputDir: optionalTrimmedStringSchema,
    dataset: optionalTrimmedStringSchema,
    loadBatchSize: z.number().int().positive(),
    materializeBatchSize: z.number().int().positive(),
    verboseProgress: z.boolean(),
  }),
  webhook: z.object({
    enabled: z.boolean(),
    timeoutMs: z.number().int().positive(),
  }),
});

export const secretsConfigSchema = z.object({
  version: z.literal(1),
  postgresUrl: optionalTrimmedStringSchema,
  webhookUrl: optionalTrimmedStringSchema,
  webhookSecret: optionalTrimmedStringSchema,
  federalRevenueShareToken: optionalTrimmedStringSchema,
});

export const runtimeConfigSchema = z
  .object({
    nodeEnv: z.string().trim().min(1),
    logLevel: logLevelSchema,
    serviceName: z.string().trim().min(1),
    logFormat: logFormatSchema,
    configDir: z.string().trim().min(1),
    configFile: z.string().trim().min(1),
    secretsFile: z.string().trim().min(1),
    loaderBin: z.string().trim().min(1),
    pipelineMode: pipelineModeSchema,
    syncStrategy: syncStrategySchema,
    dryRun: z.boolean(),
    timezone: z.string().trim().min(1),
    scheduleEnabled: z.boolean(),
    scheduleCron: z.string().trim().min(1),
    runOnStart: z.boolean(),
    checkBeforePipeline: z.boolean(),
    stateDir: z.string().trim().min(1),
    forwardLoaderOutput: z.boolean(),
    commandTimeoutMs: z.number().int().min(0),
    federalRevenue: z.object({
      referenceMode: referenceModeSchema,
      reference: optionalTrimmedStringSchema,
      outputDir: z.string().trim().min(1),
      retries: z.number().int().min(0),
      overwrite: z.boolean(),
      forceLock: z.boolean(),
      baseUrl: optionalTrimmedStringSchema,
      shareToken: optionalTrimmedStringSchema,
    }),
    import: z.object({
      inputDir: optionalTrimmedStringSchema,
      dataset: optionalTrimmedStringSchema,
      loadBatchSize: z.number().int().positive(),
      materializeBatchSize: z.number().int().positive(),
      verboseProgress: z.boolean(),
      postgresUrl: optionalTrimmedStringSchema,
    }),
    webhook: z.object({
      enabled: z.boolean(),
      url: optionalTrimmedStringSchema,
      secret: optionalTrimmedStringSchema,
      timeoutMs: z.number().int().positive(),
    }),
  })
  .superRefine((config, context) => {
    if (
      config.federalRevenue.referenceMode === "explicit" &&
      !config.federalRevenue.reference
    ) {
      context.addIssue({
        code: "custom",
        path: ["federalRevenue", "reference"],
        message:
          "Configure federalRevenue.reference quando federalRevenue.referenceMode=explicit.",
      });
    }

    if (config.webhook.enabled && !config.webhook.url) {
      context.addIssue({
        code: "custom",
        path: ["webhook", "url"],
        message:
          "Configure WEBHOOK_URL no .env ou webhookUrl no secrets.json quando webhook.enabled=true.",
      });
    }
  });

export function formatZodError(error: z.ZodError): string {
  return error.issues
    .map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join(".") : "config";
      return `${path}: ${issue.message}`;
    })
    .join("; ");
}
