import type * as React from 'react';

export interface MessageTimeProps extends Omit<
  React.TimeHTMLAttributes<HTMLTimeElement>,
  'dangerouslySetInnerHTML'
> {
  /** ISO 8601 timestamp. Optional children override the formatted time. */
  dateTime: string;
  children?: React.ReactNode;
}
