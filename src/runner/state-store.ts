import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export interface RunnerState {
  version: 1;
  lastCheckedReference?: string;
  lastCheckedAt?: string;
  lastSuccessfulReference?: string;
  lastSuccessfulPipelineAt?: string;
  lastRunId?: string;
}

export class StateStore {
  private readonly statePath: string;

  constructor(private readonly stateDir: string) {
    this.statePath = path.join(stateDir, "state.json");
  }

  async read(): Promise<RunnerState> {
    try {
      const raw = await readFile(this.statePath, "utf8");
      const parsed = JSON.parse(raw) as RunnerState;
      return { ...parsed, version: 1 };
    } catch (error) {
      if (isNotFoundError(error)) return { version: 1 };
      throw error;
    }
  }

  async update(patch: Partial<RunnerState>): Promise<RunnerState> {
    const current = await this.read();
    const next: RunnerState = { ...current, ...patch, version: 1 };
    await mkdir(this.stateDir, { recursive: true });
    await writeFile(
      this.statePath,
      `${JSON.stringify(next, null, 2)}\n`,
      "utf8",
    );
    return next;
  }
}

function isNotFoundError(error: unknown): boolean {
  return Boolean(
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "ENOENT",
  );
}
