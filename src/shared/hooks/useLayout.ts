import * as React from 'react';

export const useLayout =
  typeof document === 'undefined' ? React.useEffect : React.useLayoutEffect;
