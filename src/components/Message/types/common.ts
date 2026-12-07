import type * as React from 'react';

export type MessageType = 'incoming' | 'outgoing' | 'system';

export interface MessageProps extends React.HTMLAttributes<HTMLDivElement> {
  type: MessageType;
}

export interface MessageSenderProps extends Omit<
  React.HTMLAttributes<HTMLSpanElement>,
  'children' | 'dangerouslySetInnerHTML'
> {
  name: string;
}

export type MessageBodyProps = React.HTMLAttributes<HTMLDivElement>;
export type MessageMetaProps = React.HTMLAttributes<HTMLDivElement>;

export interface MessageTimeProps extends Omit<
  React.TimeHTMLAttributes<HTMLTimeElement>,
  'dangerouslySetInnerHTML'
> {
  /** ISO 8601 timestamp. The host supplies the formatted text in children. */
  dateTime: string;
  children: React.ReactNode;
}
