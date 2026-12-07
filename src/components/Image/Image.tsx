import * as React from 'react';
import type { ImageProps } from './types/common.js';
import { image } from './image/image.js';

export const Image = React.forwardRef<HTMLImageElement, ImageProps>(
  (
    {
      height = '100px',
      width = '100px',
      loading = 'lazy',
      decoding = 'auto',
      className,
      priority,
      variant,
      style,
      alt,
      ...rest
    },
    ref,
  ) => (
    <img
      data-testid={`rg-image-${variant ?? 'default'}`}
      {...rest}
      className={image({ variant }, className)}
      style={{ height, width, ...style }}
      loading={priority ? 'eager' : loading}
      ref={ref}
      decoding={decoding}
      alt={alt}
    />
  ),
);

Image.displayName = 'Image';
