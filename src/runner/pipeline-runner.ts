import type { RunnerConfig } from "../config/types.js";
import {
  buildCheckCommand,
  buildPipelineCommands,
} from "../loader/build-loader-command.js";
import { executeLoaderCommand } from "../loader/execute-loader-command.js";
import { parseReferenceFromLoaderOutput } from "../loader/reference-parser.js";
import type { LoaderCommandResult } from "../loader/types.js";
import type { Logger } from "../logging/logger.js";
import { createJobId, createRunId } from "../utils/ids.js";
import { StateStore } from "./state-store.js";
import { sendWebhook } from "./webhook.js";

export class PipelineRunner {
  private running = false;
  private readonly stateStore: StateStore;

  constructor(
    private readonly config: RunnerConfig,
    private readonly logger: Logger,
  ) {
    this.stateStore = new StateStore(config.stateDir);
  }

  async run(
    reason: "scheduled" | "manual" | "startup" = "manual",
  ): Promise<void> {
    if (this.running) {
      this.logger.warning(
        "job_skipped_already_running",
        "Já existe um job em execução. Novo disparo ignorado.",
        {
          reason,
        },
      );
      return;
    }

    this.running = true;

    const startedAt = new Date();
    const jobId = createJobId(startedAt);
    const runId = createRunId(startedAt);
    let reference: string | undefined;

    try {
      this.logger.info(
        "scheduled_check_started",
        "Verificação agendada iniciada.",
        {
          jobId,
          runId,
          reason,
          pipelineMode: this.config.pipelineMode,
        },
      );

      const state = await this.stateStore.read();
      const shouldRunCheck =
        this.config.checkBeforePipeline ||
        this.config.pipelineMode === "check_only";
      let checkResult: LoaderCommandResult | undefined;

      if (shouldRunCheck) {
        checkResult = await executeLoaderCommand(
          buildCheckCommand(this.config),
          this.config,
          this.logger,
          {
            jobId,
            runId,
            pipelineMode: this.config.pipelineMode,
          },
        );

        if (checkResult.exitCode !== 0) {
          await this.failPipeline(
            jobId,
            runId,
            reference,
            startedAt,
            "Falha ao verificar referência da Receita Federal.",
            checkResult,
          );
          return;
        }

        reference = parseReferenceFromLoaderOutput(
          `${checkResult.stdout}\n${checkResult.stderr}`,
        );

        if (reference) {
          await this.stateStore.update({
            lastCheckedReference: reference,
            lastCheckedAt: new Date().toISOString(),
          });
        } else {
          this.logger.warning(
            "reference_not_detected",
            "Não foi possível detectar a referência YYYY-MM na saída do Loader.",
            {
              jobId,
              runId,
              pipelineMode: this.config.pipelineMode,
            },
          );
        }
      }

      if (this.config.pipelineMode === "check_only") {
        this.logger.info(
          "scheduled_check_finished",
          "Verificação agendada finalizada.",
          {
            jobId,
            runId,
            reference,
            pipelineMode: this.config.pipelineMode,
            durationMs: Date.now() - startedAt.getTime(),
          },
        );
        return;
      }

      if (
        this.config.syncStrategy === "on_new_reference" &&
        reference &&
        state.lastSuccessfulReference === reference
      ) {
        this.logger.info(
          "no_new_reference",
          "Nenhuma referência nova encontrada. Pipeline não será executado.",
          {
            jobId,
            runId,
            reference,
            pipelineMode: this.config.pipelineMode,
          },
        );

        await sendWebhook(this.config, this.logger, {
          timestamp: new Date().toISOString(),
          service: this.config.serviceName,
          event: "no_new_reference",
          jobId,
          runId,
          reference,
          pipelineMode: this.config.pipelineMode,
          status: "skipped",
          message: "Nenhuma referência nova encontrada.",
        });

        return;
      }

      if (reference) {
        this.logger.info(
          "new_reference_found",
          "Referência nova encontrada ou ainda não processada com sucesso.",
          {
            jobId,
            runId,
            reference,
            previousReference: state.lastSuccessfulReference,
            pipelineMode: this.config.pipelineMode,
          },
        );

        await sendWebhook(this.config, this.logger, {
          timestamp: new Date().toISOString(),
          service: this.config.serviceName,
          event: "new_reference_found",
          jobId,
          runId,
          reference,
          pipelineMode: this.config.pipelineMode,
          status: "success",
          message:
            "Referência nova encontrada ou ainda não processada com sucesso.",
        });
      }

      this.logger.info("pipeline_started", "Pipeline iniciado.", {
        jobId,
        runId,
        reference,
        pipelineMode: this.config.pipelineMode,
      });

      const commands = buildPipelineCommands(this.config, reference);
      const results: LoaderCommandResult[] = [];

      for (const command of commands) {
        const result = await executeLoaderCommand(
          command,
          this.config,
          this.logger,
          {
            jobId,
            runId,
            reference,
            pipelineMode: this.config.pipelineMode,
          },
        );

        results.push(result);

        if (result.exitCode !== 0) {
          await this.failPipeline(
            jobId,
            runId,
            reference,
            startedAt,
            "Pipeline do CNPJ DB Loader falhou.",
            result,
          );
          return;
        }
      }

      const durationMs = Date.now() - startedAt.getTime();
      await this.stateStore.update({
        lastSuccessfulReference: reference,
        lastSuccessfulPipelineAt: new Date().toISOString(),
        lastRunId: runId,
      });

      this.logger.info(
        "pipeline_finished",
        "Pipeline do CNPJ DB Loader concluído com sucesso.",
        {
          jobId,
          runId,
          reference,
          pipelineMode: this.config.pipelineMode,
          durationMs,
          commandCount: results.length,
        },
      );

      await sendWebhook(this.config, this.logger, {
        timestamp: new Date().toISOString(),
        service: this.config.serviceName,
        event: "pipeline_finished",
        jobId,
        runId,
        reference,
        pipelineMode: this.config.pipelineMode,
        status: "success",
        message: "Pipeline do CNPJ DB Loader concluído com sucesso.",
        details: {
          durationMs,
          commandCount: results.length,
        },
      });
    } catch (error) {
      await this.failPipeline(
        jobId,
        runId,
        reference,
        startedAt,
        "Erro inesperado ao executar pipeline.",
        undefined,
        error,
      );
    } finally {
      this.running = false;
    }
  }

  private async failPipeline(
    jobId: string,
    runId: string,
    reference: string | undefined,
    startedAt: Date,
    message: string,
    failedCommand?: LoaderCommandResult,
    error?: unknown,
  ): Promise<void> {
    const durationMs = Date.now() - startedAt.getTime();
    const errorMessage =
      error instanceof Error
        ? error.message
        : error
          ? String(error)
          : undefined;

    this.logger.error("pipeline_failed", message, {
      jobId,
      runId,
      reference,
      pipelineMode: this.config.pipelineMode,
      durationMs,
      exitCode: failedCommand?.exitCode,
      failedStage: failedCommand?.stage,
      error: {
        message: errorMessage,
        stderr: failedCommand?.stderr || undefined,
      },
    });

    await sendWebhook(this.config, this.logger, {
      timestamp: new Date().toISOString(),
      service: this.config.serviceName,
      event: failedCommand ? "loader_command_failed" : "pipeline_failed",
      jobId,
      runId,
      reference,
      pipelineMode: this.config.pipelineMode,
      status: "failure",
      message,
      details: {
        durationMs,
        exitCode: failedCommand?.exitCode,
        failedStage: failedCommand?.stage,
        errorMessage,
      },
    });
  }
}
