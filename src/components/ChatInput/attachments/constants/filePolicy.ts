import type { FilePolicy } from '../../../../types/index.js';

export const defaults: FilePolicy = {
  accept: ['*/*'],
  maxFiles: 10,
  maxBytes: 10 * 1024 * 1024,
};
