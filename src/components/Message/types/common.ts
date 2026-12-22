import type * as React from 'react';

export type MessageType = 'incoming' | 'outgoing' | 'system';

export interface MessageProps extends React.HTMLAttributes<HTMLDivElement> {
  type: MessageType;
}
