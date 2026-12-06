import { createContext, useContext } from 'react';

export type Say = (text: string, tone?: 'done' | 'problem') => void;

export const ToastContext = createContext<Say>(() => {});

export const useSay = () => useContext(ToastContext);
