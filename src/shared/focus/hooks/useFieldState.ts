import * as React from 'react';
import type { Field, FieldState } from '../types/field.js';

export function useFieldState<T extends Field>(): FieldState<T> {
  const [node, register] = React.useState<T | null>(null);

  return React.useMemo(() => ({ node, register }), [node]);
}
