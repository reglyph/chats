import * as React from 'react';
import { Image } from '../Image/index.js';
import { avatar } from './avatar/avatar.js';
import type { AvatarProps } from './types/common.js';

function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const first = Array.from(words[0])[0];
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : '';

  return first ? (first + last).toUpperCase() : '?';
}

type PhotoProps = Pick<AvatarProps, 'fallback' | 'onError'> & { src: string };

// Key the failure state to this image, leaving the avatar and its ref in place.
function Photo({ src, fallback, onError }: PhotoProps) {
  const [failed, setFailed] = React.useState(false);

  if (failed) return <>{fallback}</>;

  return (
    <Image
      alt=""
      src={src}
      width="100%"
      height="100%"
      variant="inherit"
      className={avatar('image')}
      onError={(event) => {
        onError?.(event);

        if (!event.defaultPrevented) setFailed(true);
      }}
    />
  );
}

export const Avatar = React.forwardRef<HTMLSpanElement, AvatarProps>(
  (
    {
      name,
      src,
      fallback = initials(name),
      variant = 'circle',
      size,
      decorative = false,
      onError,
      className,
      style,
      ...rest
    },
    ref,
  ) => {
    const hidden = decorative || !name.trim();
    const url = src?.trim();

    return (
      <span
        role={hidden ? undefined : 'img'}
        aria-label={hidden ? undefined : name}
        aria-hidden={hidden || undefined}
        {...rest}
        ref={ref}
        className={avatar({ variant }, className)}
        style={{ width: size, height: size, ...style }}
      >
        {url ? (
          <Photo key={url} src={url} fallback={fallback} onError={onError} />
        ) : (
          fallback
        )}
      </span>
    );
  },
);

Avatar.displayName = 'Avatar';
