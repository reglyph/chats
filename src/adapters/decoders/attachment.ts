import type { Attachment, FilePolicy } from '../../types/index.js';
import { field, object, invalid, positiveInt } from './fields.js';

export function filePolicy(data: unknown): FilePolicy | undefined {
  if (data === undefined) return;

  const policy = object(data);
  const types = policy.accept;
  const count = policy.maxFiles;

  if (!Array.isArray(types) || !types.length) invalid();

  return {
    accept: types.map(field),
    maxBytes: positiveInt(policy.maxBytes),
    ...(count !== undefined && { maxFiles: positiveInt(count) }),
  };
}

export type Source = 'standard' | 'custom';

export function attachment(data: unknown, source: Source): Attachment {
  const custom = source === 'custom';
  const item = object(data);
  const kind = item.kind;

  if (kind !== 'image' && kind !== 'file') invalid();

  // HTTP responses cannot provide links. Only a host adapter can supply a URL,
  // still subject to the UI's scheme and origin checks.
  return {
    id: field(item.id),
    kind,
    name: field(item.name),
    size: positiveInt(item.size),
    ...(custom && item.url !== undefined && { url: field(item.url) }),
    ...(custom && item.alt !== undefined && { alt: field(item.alt) }),
  };
}
