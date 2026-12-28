import type {
  AdapterError,
  FilePolicy,
  SupportAdapter,
} from '../../types/index.js';

export type Upload = NonNullable<SupportAdapter['upload']>;

export function validateFile(file: File, policy: FilePolicy) {
  if (!file.size) return 'This file is empty. Choose another file.';
  if (file.size > policy.maxBytes)
    return (
      'File too large. Maximum size is ' +
      policy.maxBytes.toLocaleString('en-US') +
      ' bytes.'
    );
  if (!policy.accept.includes(file.type))
    return 'Unsupported file type. Choose another file.';

  return undefined;
}

export function uploadError(error: AdapterError) {
  if (error.code === 'STORAGE_FULL') return 'The upload storage is full.';
  if (error.code === 'UNSUPPORTED_FILE')
    return 'Unsupported file format or contents.';
  if (error.code === 'FILE_TOO_LARGE') return 'File too large for this server.';
  if (error.scope === 'resource') return 'This file is unavailable.';
  if (error.retryable) return 'Upload failed. Try again or remove the file.';

  return 'Upload rejected. Check the file format and size.';
}
