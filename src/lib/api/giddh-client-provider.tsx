"use client";

import { createContext, type ReactNode, useContext, useMemo } from "react";

import { createGiddhClient, type GiddhClient } from "./giddh-client";

const GiddhClientContext = createContext<GiddhClient | null>(null);

type GiddhClientProviderProps = {
  /** From getClientConfig() on the server, so the browser never reads env. */
  apiUrl: string;
  apiUrlUk?: string | undefined;
  children: ReactNode;
};

export function GiddhClientProvider({ apiUrl, apiUrlUk, children }: GiddhClientProviderProps) {
  const client = useMemo(() => createGiddhClient({ apiUrl, apiUrlUk }), [apiUrl, apiUrlUk]);
  return <GiddhClientContext.Provider value={client}>{children}</GiddhClientContext.Provider>;
}

export function useGiddhClient(): GiddhClient {
  const client = useContext(GiddhClientContext);
  if (!client) throw new Error("useGiddhClient needs a GiddhClientProvider above it");
  return client;
}
