import { createContext, useContext } from 'react';
import type { Admin } from '../api/types';

export const SessionContext = createContext<Admin | null>(null);

export function useMe() {
  const me = useContext(SessionContext);
  if (!me) {
    throw new Error('No signed-in staff member');
  }
  return me;
}
