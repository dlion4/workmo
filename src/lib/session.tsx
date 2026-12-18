"use client";

/* Session context for dashboards. The session lives in this browser (storage.ts);
   it is read after mount so server HTML never disagrees with the client. */

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { readSession, type Session } from "@/lib/storage";

interface SessionState {
  ready: boolean;
  session: Session | null;
}

const SessionCtx = createContext<SessionState>({ ready: false, session: null });

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>({ ready: false, session: null });
  useEffect(() => {
    setState({ ready: true, session: readSession() });
  }, []);
  return <SessionCtx.Provider value={state}>{children}</SessionCtx.Provider>;
}

export function useSessionState(): SessionState {
  return useContext(SessionCtx);
}
