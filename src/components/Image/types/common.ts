import * as React from 'react';
import type { ImageVariants } from '../image/image.js';

export interface ImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  height?: string | number;
  width?: string | number;
  src?: string;
  alt: string;
  variant?: ImageVariants;
  className?: string;
  priority?: boolean;
}

export type ImageRef = React.Ref<HTMLImageElement>;
