export function fail(code: string): never {
  throw new Error('[ReglyphChats] ' + code);
}

export function dictionary(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
