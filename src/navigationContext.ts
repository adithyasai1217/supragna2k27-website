import { createContext } from 'react';

export const navContext = createContext<{
  goToPage?: (page: string, options?: { transition?: boolean }) => void;
  preloadPage?: (page: string) => void;
}>({});
