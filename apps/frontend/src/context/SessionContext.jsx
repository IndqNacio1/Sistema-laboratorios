import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { getCurrentUser } from '../services/authService.js';
import { getSessionToken } from '../services/session.js';

const SessionContext = createContext(null);
export const useSession = () => useContext(SessionContext);

export function SessionProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [revision, setRevision] = useState(0);
  const pending = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    pending.current = controller;
    setError(null);
    if (!getSessionToken()) {
      setUser(null);
      setLoading(false);
      return () => controller.abort();
    }
    setLoading(true);
    getCurrentUser({ signal: controller.signal })
      .then((current) => { if (!controller.signal.aborted) setUser(current); })
      .catch((failure) => {
        if (controller.signal.aborted) return;
        setUser(null);
        if (failure.status !== 401) setError(failure);
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    const clear = () => { pending.current?.abort(); setUser(null); setLoading(false); setError(null); };
    window.addEventListener('laboratorio-session-cleared', clear);
    return () => window.removeEventListener('laboratorio-session-cleared', clear);
  }, []);
  const acceptSession = current => {
    pending.current?.abort();
    flushSync(() => { setUser(current); setLoading(false); setError(null); });
  };
  return <SessionContext.Provider value={{ user, loading, error, acceptSession, retry: () => setRevision((value) => value + 1) }}>{children}</SessionContext.Provider>;
}
