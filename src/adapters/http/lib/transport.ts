import type { AdapterError } from '../../../types/index.js';
import { failure, object } from '../../decoders/index.js';

export function createTransport(
  base: string,
  session: { generation: number; token: string },
) {
  async function transfer(
    path: string,
    signal: AbortSignal,
    init: RequestInit,
    binary = false,
  ) {
    const current = session.generation;
    let response: Response;
    let data: unknown;

    try {
      response = await fetch(base + path, {
        ...init,
        signal,
        credentials: path === '/session' ? 'same-origin' : 'omit',
        redirect: 'error',
        headers: {
          ...(path === '/session'
            ? {}
            : { Authorization: `Bearer ${session.token}` }),
          ...init.headers,
        },
      });
      data =
        binary && response.ok ? await response.blob() : await response.json();
    } catch {
      signal.throwIfAborted();

      throw {
        scope: 'operation',
        code: 'REQUEST_FAILED',
        retryable: true,
      } satisfies AdapterError;
    }

    signal.throwIfAborted();

    if (current !== session.generation)
      throw new DOMException('Session replaced', 'AbortError');
    if (!response.ok) throw failure(object(data));

    return data;
  }

  async function request(path: string, signal: AbortSignal, body?: object) {
    const form = body instanceof FormData;
    const result = await transfer(path, signal, {
      method: body ? 'POST' : 'GET',
      headers: {
        ...(body && !form && { 'Content-Type': 'application/json' }),
      },
      body: form ? body : JSON.stringify(body),
    });

    return object(result);
  }

  return { transfer, request };
}
