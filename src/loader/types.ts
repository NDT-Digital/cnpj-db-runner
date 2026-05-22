export interface LoaderCommandPlan {
  stage: string;
  command: string;
  args: string[];
}

export interface LoaderCommandResult extends LoaderCommandPlan {
  exitCode: number;
  stdout: string;
  stderr: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  timedOut: boolean;
}
