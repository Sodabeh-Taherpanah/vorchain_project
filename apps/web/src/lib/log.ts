/**
 * Structured logging for server code: one JSON object per line on stdout/stderr, so Coolify and
 * any log shipper can parse it. Never pass file contents or visitor input here (privacy rule).
 */
export type LogLevel = 'info' | 'warn' | 'error';

export function logLine(
  level: LogLevel,
  message: string,
  fields: Record<string, string | number | boolean> = {},
  now: () => Date = () => new Date(),
): string {
  return JSON.stringify({ time: now().toISOString(), level, message, ...fields });
}

export function log(
  level: LogLevel,
  message: string,
  fields: Record<string, string | number | boolean> = {},
): void {
  const line = logLine(level, message, fields);
  if (level === 'error') console.error(line);
  else console.log(line);
}
