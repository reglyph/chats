import type * as React from 'react';

export type MessageType = 'incoming' | 'outgoing' | 'system';

export interface MessageProps extends React.HTMLAttributes<HTMLDivElement> {
  type: MessageType;
}

export interface MessageSenderProps extends Omit<
  React.HTMLAttributes<HTMLSpanElement>,
  'children'
> {
  name: string;
}

export type MessageBodyProps = React.HTMLAttributes<HTMLDivElement>;
export type MessageMetaProps = React.HTMLAttributes<HTMLDivElement>;

export interface MessageTimeProps extends React.TimeHTMLAttributes<HTMLTimeElement> {
  /** ISO 8601 timestamp. The host supplies the formatted text in children. */
  dateTime: string;
  children: React.ReactNode;
}
