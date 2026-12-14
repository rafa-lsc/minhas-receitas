"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

interface NetworkStatusContextValue {
  isOnline: boolean;
}

const NetworkStatusContext = createContext<NetworkStatusContextValue>({
  isOnline: true,
});

export function NetworkStatusProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return (
    <NetworkStatusContext.Provider value={{ isOnline }}>
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="sticky top-0 z-40 bg-[#093D59] text-white px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2 shadow-xs"
        >
          <WifiOff className="w-3.5 h-3.5 text-[#7EBFF6] shrink-0" />
          <span>Modo offline — somente leitura</span>
        </div>
      )}
      {children}
    </NetworkStatusContext.Provider>
  );
}

export function useNetworkStatus(): NetworkStatusContextValue {
  return useContext(NetworkStatusContext);
}
