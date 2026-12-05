import type * as React from 'react';

export interface ChatHeaderProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  'children' | 'dangerouslySetInnerHTML'
> {
  heading: React.ReactNode;
  avatar?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}
