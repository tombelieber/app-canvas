const ceiling = 600;

export function checkSizeRatchet(sources: ReadonlyMap<string, string>, baseline: Record<string, number>): string[] {
  const violations: string[] = [];
  for (const [file, source] of sources) {
    const lines = source ? source.split(/\r\n|\n|\r/).length - Number(/[\r\n]$/.test(source)) : 0;
    const max = baseline[file] ?? ceiling;
    if (lines > max) violations.push(`${file} has ${lines} lines (limit ${max})`);
    if (Object.hasOwn(baseline, file) && lines < max) {
      violations.push(`Lower the size baseline for ${file} to ${lines}, or remove it at ${ceiling} lines or less`);
    }
  }
  for (const [file, limit] of Object.entries(baseline)) {
    if (!sources.has(file) || !Number.isInteger(limit) || limit <= ceiling) {
      violations.push(`Remove or correct stale size baseline for ${file}`);
    }
  }
  return violations;
}
