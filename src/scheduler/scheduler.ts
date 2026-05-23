import cron, { type ScheduledTask } from "node-cron";
import type { RunnerConfig } from "../config/types.js";
import type { Logger } from "../logging/logger.js";
import type { PipelineRunner } from "../runner/pipeline-runner.js";
import { assertValidCronExpression } from "./cron.js";

export class RunnerScheduler {
  private task?: ScheduledTask;
  private keepAliveTimer?: NodeJS.Timeout;

  constructor(
    private readonly config: RunnerConfig,
    private readonly logger: Logger,
    private readonly runner: PipelineRunner,
  ) {
    assertValidCronExpression(this.config.scheduleCron);
  }

  start(): void {
    if (!this.config.scheduleEnabled) {
      this.logger.warning(
        "schedule_disabled",
        "Agendamento desabilitado por configuração. Processo permanecerá ativo.",
        {
          cron: this.config.scheduleCron,
          timezone: this.config.timezone,
        },
      );
      this.keepAlive();
      return;
    }

    this.logger.info("schedule_registered", "Agendamento registrado.", {
      cron: this.config.scheduleCron,
      timezone: this.config.timezone,
      scheduler: "node-cron",
    });

    this.task = cron.schedule(
      this.config.scheduleCron,
      () => {
        void this.runner.run("scheduled");
      },
      {
        timezone: this.config.timezone,
        noOverlap: true,
      },
    );
  }

  stop(): void {
    this.task?.stop();
    this.task = undefined;

    if (this.keepAliveTimer) {
      clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = undefined;
    }
  }

  private keepAlive(): void {
    this.keepAliveTimer = setInterval(() => {
      this.logger.debug(
        "runner_keepalive",
        "Runner ativo aguardando sinal de encerramento.",
        {
          scheduleEnabled: this.config.scheduleEnabled,
        },
      );
    }, 300_000);
  }
}
