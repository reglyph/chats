import * as React from 'react';
import { createClock } from '../utils/createClock.js';
import type { DateSeparators, MessageAnimation } from '../types/common.js';

export const defaults = {
  clock: createClock('default'),
  dateSeparators: 'relative' as DateSeparators,
  messageAnimation: 'fade' as MessageAnimation,
};
export const Settings = React.createContext(defaults);
