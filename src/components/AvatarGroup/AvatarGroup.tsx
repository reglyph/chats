import * as React from 'react';
import { avatarGroup } from './avatar-group/avatar-group.js';
import type { AvatarGroupProps } from './types/common.js';

function remainingTeam(count: number) {
  const label =
    count === 1 ? '1 more team member' : `${count} more team members`;

  return (
    <span role="img" aria-label={label}>
      +{count}
    </span>
  );
}

export const AvatarGroup = React.forwardRef<HTMLSpanElement, AvatarGroupProps>(
  (
    {
      children,
      limit = 3,
      formatRemaining = remainingTeam,
      className,
      ...rest
    },
    ref,
  ) => {
    const avatars = React.Children.toArray(children);

    if (!avatars.length) return null;

    const visible = avatars.slice(0, Math.max(0, Math.floor(limit)));
    const remaining = avatars.length - visible.length;

    return (
      <span
        role="group"
        {...rest}
        ref={ref}
        aria-label={
          rest['aria-label'] ??
          (rest['aria-labelledby'] ? undefined : 'Support team')
        }
        className={avatarGroup(null, className)}
      >
        {React.Children.map(visible, (child) => (
          <span className={avatarGroup('item')}>{child}</span>
        ))}
        {remaining > 0 && (
          <span className={avatarGroup('more')}>
            {formatRemaining(remaining)}
          </span>
        )}
      </span>
    );
  },
);

AvatarGroup.displayName = 'AvatarGroup';
