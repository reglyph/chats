import type * as React from 'react';

export interface MessageSenderProps extends Omit<
  React.HTMLAttributes<HTMLSpanElement>,
  'children' | 'dangerouslySetInnerHTML'
> {
  name: string;
}
