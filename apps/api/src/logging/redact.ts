export const REDACTED = '[REDACTED]';

/** Only these keys survive redaction; everything else (coordinates, addresses, places, secrets) is dropped. */
export const SAFE_LOG_KEYS: ReadonlySet<string> = new Set([
  'requestId',
  'provider',
  'providerId',
  'status',
  'statusCode',
  'code',
  'durationMs',
  'count',
  'optionCount',
  'warningCount',
  'method',
  'route',
  'errorName',
  'name',
  'type',
  'outcome',
]);

const EMAIL = /[^\s@,;:<>()"']+@[^\s@,;:<>()"']+\.[A-Za-z]{2,}/g;
const COORDINATE_PAIR = /-?\d{1,3}\.\d{2,}\s*[,;/ ]\s*-?\d{1,3}\.\d{2,}/g;
const COORDINATE_FIELD = /\b(lat|lng|lon|latitude|longitude)\b"?\s*[=:]\s*-?\d+(\.\d+)?/gi;
const GOOGLE_KEY = /AIza[0-9A-Za-z_-]{20,}/g;
const SECRET_FIELD = /\b(key|token|secret|password|authorization|cookie)\b\s*[=:]\s*\S+/gi;
const BEARER = /\bBearer\s+\S+/gi;

const SCRUBBERS: readonly RegExp[] = [
  EMAIL,
  GOOGLE_KEY,
  BEARER,
  SECRET_FIELD,
  COORDINATE_FIELD,
  COORDINATE_PAIR,
];

/** Masks PII patterns inside free text (e.g. a Nest log message). */
export function redactText(text: string): string {
  return SCRUBBERS.reduce((out, pattern) => out.replace(pattern, REDACTED), text);
}

function redactValue(value: unknown): unknown {
  if (typeof value === 'string') return redactText(value);
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  return REDACTED;
}

/** Pure allow-list redaction of a structured log context. Nested objects are never traversed or emitted. */
export function redactContext(context: Record<string, unknown>): Record<string, unknown> {
  const safe: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(context)) {
    if (value !== undefined) safe[key] = SAFE_LOG_KEYS.has(key) ? redactValue(value) : REDACTED;
  }
  return safe;
}

/** Redacts one log argument: strings are scrubbed, objects are allow-listed, Errors reduce to their name. */
export function redactArgument(arg: unknown): unknown {
  if (typeof arg === 'string') return redactText(arg);
  if (arg instanceof Error) return { errorName: arg.name };
  if (typeof arg === 'object' && arg !== null) return redactContext(arg as Record<string, unknown>);
  return typeof arg === 'number' || typeof arg === 'boolean' ? arg : REDACTED;
}
