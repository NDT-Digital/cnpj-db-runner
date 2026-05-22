import type { RunnerConfig } from '../config/types.js';
import type { Logger } from '../logging/logger.js';
import type { PipelineRunner } from '../runner/pipeline-runner.js';
import { cronMatches, parseCron } from './cron.js';
import { getMinuteKey, getZonedDateParts } from './timezone.js';

export class RunnerScheduler {
  private timer?: NodeJS.Timeout;
  private lastRunMinuteKey?: string;
  private readonly cron;

  constructor(
    private readonly config: RunnerConfig,
    private readonly logger: Logger,
    private readonly runner: PipelineRunner,
  ) {
    this.cron = parseCron(this.config.scheduleCron);
  }

  start(): void {
    if (!this.config.scheduleEnabled) {
      this.logger.warning('schedule_disabled', 'Agendamento desabilitado por configuração. Processo permanecerá ativo.', {
        cron: this.config.scheduleCron,
        timezone: this.config.timezone,
      });
      this.keepAlive();
      return;
    }

    this.logger.info('schedule_registered', 'Agendamento registrado.', {
      cron: this.config.scheduleCron,
      timezone: this.config.timezone,
    });

    this.timer = setInterval(() => {
      void this.tick();
    }, 30_000);

    void this.tick();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async tick(): Promise<void> {
    const now = new Date();
    const minuteKey = getMinuteKey(now, this.config.timezone);

    if (this.lastRunMinuteKey === minuteKey) return;

    const parts = getZonedDateParts(now, this.config.timezone);
    if (!cronMatches(this.cron, parts)) return;

    this.lastRunMinuteKey = minuteKey;
    await this.runner.run('scheduled');
  }

  private keepAlive(): void {
    this.timer = setInterval(() => {
      this.logger.debug('runner_keepalive', 'Runner ativo aguardando sinal de encerramento.', {
        scheduleEnabled: this.config.scheduleEnabled,
      });
    }, 300_000);
  }
}
