import * as React from 'react';
import type { FieldState } from '../types/field.js';

export const InboxSearch =
  React.createContext<FieldState<HTMLInputElement> | null>(null);
