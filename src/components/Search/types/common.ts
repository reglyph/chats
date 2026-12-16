import type * as React from 'react';

export interface SearchProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'defaultValue' | 'children' | 'dangerouslySetInnerHTML'
> {
  value: string;
  onValueChange: (value: string) => void;
  error?: string;
  clearLabel?: string;
  icon?: React.ReactNode;
  clearIcon?: React.ReactNode;
}
