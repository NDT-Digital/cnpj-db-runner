import { randomBytes } from "node:crypto";

export function createJobId(date = new Date()): string {
  return `job_${formatDateCompact(date)}`;
}

export function createRunId(date = new Date()): string {
  return `run_${formatDateCompact(date)}_${randomBytes(3).toString("hex")}`;
}

function formatDateCompact(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  const hour = String(date.getUTCHours()).padStart(2, "0");
  const minute = String(date.getUTCMinutes()).padStart(2, "0");
  const second = String(date.getUTCSeconds()).padStart(2, "0");

  return `${year}${month}${day}_${hour}${minute}${second}`;
}
