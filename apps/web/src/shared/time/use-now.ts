import { useEffect, useReducer } from 'react';

const REFRESH_MS = 60_000;

/** The current time, for texts such as "9 min ago" that must stay true while the page is open. */
export const useNow = (): Date => {
  const [, refresh] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  return new Date();
};
