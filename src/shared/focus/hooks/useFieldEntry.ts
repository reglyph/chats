import * as React from 'react';
import type { Field, FieldState } from '../types/field.js';

// Only skip list tab stops when there is a keyboard entry point in this scope.
export function useFieldEntry<T extends Field>(
  scope: FieldState<T> | null,
  field: React.RefObject<T | null>,
  enabled: boolean,
) {
  React.useImperativeHandle(
    enabled ? scope?.register : undefined,
    () => field.current!,
    [field],
  );
}
