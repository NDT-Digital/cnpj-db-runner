import cron from "node-cron";

export function validateCronExpression(expression: string): boolean {
  return cron.validate(expression);
}

export function assertValidCronExpression(expression: string): void {
  if (!validateCronExpression(expression)) {
    throw new Error(`Expressão cron inválida: ${expression}`);
  }
}
