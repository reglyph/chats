import { createContext } from 'react';

// Only the recovery action needs to know whether it would overwrite a draft.
export const DraftBusy = createContext(false);
