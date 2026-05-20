// Thin logging wrapper.
//
// Production: this is where you'd plug Sentry, Logtail, Datadog, etc.
// For now it's console with a structured shape so production replacement
// is a one-file change.

type Level = 'debug' | 'info' | 'warn' | 'error';

function log(level: Level, event: string, data?: Record<string, unknown>) {
  const payload = {
    level,
    event,
    ts: new Date().toISOString(),
    ...(data ?? {}),
  };
  const line = JSON.stringify(payload);
  switch (level) {
    case 'error':
      console.error(line);
      break;
    case 'warn':
      console.warn(line);
      break;
    default:
      console.log(line);
  }
}

export const logger = {
  debug: (event: string, data?: Record<string, unknown>) => log('debug', event, data),
  info: (event: string, data?: Record<string, unknown>) => log('info', event, data),
  warn: (event: string, data?: Record<string, unknown>) => log('warn', event, data),
  error: (event: string, data?: Record<string, unknown>) => log('error', event, data),
};
