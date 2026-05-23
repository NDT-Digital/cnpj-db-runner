export function parseReferenceFromLoaderOutput(
  output: string,
): string | undefined {
  const matches = output.match(/20\d{2}-(0[1-9]|1[0-2])/g);
  if (!matches || matches.length === 0) return undefined;

  const uniqueSorted = Array.from(new Set(matches)).sort();
  return uniqueSorted.at(-1);
}
