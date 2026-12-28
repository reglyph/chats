import * as React from 'react';
import { status as statusClass } from './status/status.js';
import type { StatusProps } from './types/common.js';

const labels = {
  online: 'Online',
  offline: 'Offline',
  dnd: 'Do not disturb',
};

export const Status = React.forwardRef<HTMLSpanElement, StatusProps>(
  ({ status, label, indicator, compact, className, ...rest }, ref) => {
    if (!status) return null;

    return (
      <span {...rest} ref={ref} className={statusClass({ compact }, className)}>
        {indicator === undefined ? (
          <span
            aria-hidden="true"
            className={statusClass('indicator', { state: status })}
          />
        ) : (
          indicator != null && <span aria-hidden="true">{indicator}</span>
        )}
        <span className={statusClass('label')}>{label ?? labels[status]}</span>
      </span>
    );
  },
);

Status.displayName = 'Status';
