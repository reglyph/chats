import type * as React from 'react';

export interface AvatarProps extends Omit<
  React.HTMLAttributes<HTMLSpanElement>,
  'children' | 'onError' | 'dangerouslySetInnerHTML'
> {
  /** Accessible name and source of fallback initials. */
  name: string;
  src?: string;
  fallback?: React.ReactNode;
  size?: number | string;
  variant?: 'circle' | 'rounded' | 'square';
  /** Hide the avatar from assistive technology when the name is already visible. */
  decorative?: boolean;
  /** Call preventDefault to keep control of the image after a load error. */
  onError?: React.ReactEventHandler<HTMLImageElement>;
}
