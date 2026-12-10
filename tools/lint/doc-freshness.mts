export function checkDocFreshness(agents: string, scripts: Record<string, string>): string[] {
  const names = new Set(Array.from(agents.matchAll(/\bnpm\s+run\s+([\w:-]+)/g), match => match[1]));
  return [...names].filter(name => !Object.hasOwn(scripts, name))
    .map(name => `AGENTS.md references missing npm script: ${name}`);
}
