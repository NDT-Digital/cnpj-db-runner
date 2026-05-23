import { createHmac } from "node:crypto";
import type { RunnerConfig } from "../config/types.js";
import type { Logger } from "../logging/logger.js";

export interface WebhookPayload {
  timestamp: string;
  service: string;
  event: string;
  jobId: string;
  runId: string;
  reference?: string;
  pipelineMode: string;
  status: "success" | "failure" | "skipped";
  message: string;
  details?: Record<string, unknown>;
}

export async function sendWebhook(
  config: RunnerConfig,
  logger: Logger,
  payload: WebhookPayload,
): Promise<void> {
  if (!config.webhook.enabled || !config.webhook.url) return;

  const body = JSON.stringify(payload);
  const headers: Record<string, string> = {
    "content-type": "application/json",
    "user-agent": "cnpj-db-runner",
    "x-runner-event": payload.event,
  };

  if (config.webhook.secret) {
    headers["x-runner-signature"] =
      `sha256=${createHmac("sha256", config.webhook.secret).update(body).digest("hex")}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    config.webhook.timeoutMs,
  );

  try {
    const response = await fetch(config.webhook.url, {
      method: "POST",
      headers,
      body,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Webhook returned HTTP ${response.status}.`);
    }

    logger.info("webhook_sent", "Webhook enviado com sucesso.", {
      jobId: payload.jobId,
      runId: payload.runId,
      webhookEvent: payload.event,
      statusCode: response.status,
    });
  } catch (error) {
    logger.error("webhook_failed", "Falha ao enviar webhook.", {
      jobId: payload.jobId,
      runId: payload.runId,
      webhookEvent: payload.event,
      error: {
        message: error instanceof Error ? error.message : String(error),
      },
    });
  } finally {
    clearTimeout(timeout);
  }
}
