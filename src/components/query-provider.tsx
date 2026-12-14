"use client";

import { useEffect, useState } from "react";
import { QueryClient, useQueryClient } from "@tanstack/react-query";
import {
  PersistQueryClientProvider,
  type PersistedClient,
  type Persister,
} from "@tanstack/react-query-persist-client";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const CACHE_STORAGE_KEY = "minhas-receitas-rq-cache-v1";
const CACHE_USER_KEY = "minhas-receitas-rq-user-v1";
const CACHE_BUSTER = "v1";
const MAX_CACHE_AGE_MS = 1000 * 60 * 60 * 24; // 24h

function createLocalStoragePersister(): Persister {
  return {
    persistClient: (client: PersistedClient) => {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(client));
      } catch {
        // Ignore storage quota or private browsing errors
      }
    },
    restoreClient: (): PersistedClient | undefined => {
      if (typeof window === "undefined") return undefined;
      try {
        const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
        if (!raw) return undefined;
        return JSON.parse(raw) as PersistedClient;
      } catch {
        return undefined;
      }
    },
    removeClient: () => {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.removeItem(CACHE_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    },
  };
}

export function clearPersistedQueryCache(queryClient: QueryClient) {
  queryClient.clear();
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(CACHE_STORAGE_KEY);
      window.localStorage.removeItem(CACHE_USER_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000, // 1 minuto sem refetch redundante ao alternar abas
        gcTime: MAX_CACHE_AGE_MS,
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
        retry: 1,
      },
    },
  });
}

function AuthCacheSync() {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const supabase = createClient();

    // Evita reutilizar cache persistido de outro usuário no mesmo aparelho
    void supabase.auth.getSession().then(({ data: { session } }) => {
      const currentUserId = session?.user?.id ?? null;
      try {
        const storedUserId = window.localStorage.getItem(CACHE_USER_KEY);
        if (currentUserId && storedUserId && storedUserId !== currentUserId) {
          clearPersistedQueryCache(queryClient);
        }
        if (currentUserId) {
          window.localStorage.setItem(CACHE_USER_KEY, currentUserId);
        }
      } catch {
        // Ignore storage errors
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        clearPersistedQueryCache(queryClient);
        return;
      }
      if (event === "SIGNED_IN" && session?.user?.id) {
        try {
          const storedUserId = window.localStorage.getItem(CACHE_USER_KEY);
          if (storedUserId && storedUserId !== session.user.id) {
            clearPersistedQueryCache(queryClient);
          }
          window.localStorage.setItem(CACHE_USER_KEY, session.user.id);
        } catch {
          // Ignore storage errors
        }
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [queryClient]);

  return null;
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(makeQueryClient);
  const [persister] = useState(createLocalStoragePersister);

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: MAX_CACHE_AGE_MS,
        buster: CACHE_BUSTER,
      }}
    >
      <AuthCacheSync />
      {children}
    </PersistQueryClientProvider>
  );
}
