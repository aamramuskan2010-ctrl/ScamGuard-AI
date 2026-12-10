import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { metaApi } from '../lib/api';
import type { PublicConfig } from '../lib/types';

const ConfigContext = createContext<{ config: PublicConfig | null; offline: boolean }>({ config: null, offline: false });

let cached: PublicConfig | null = null;
let inflight: Promise<PublicConfig> | null = null;

function loadConfig(): Promise<PublicConfig> {
  if (cached) return Promise.resolve(cached);
  if (!inflight) {
    inflight = metaApi
      .config()
      .then((res) => {
        cached = res.config;
        return res.config;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export function ConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<PublicConfig | null>(cached);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let mounted = true;
    loadConfig()
      .then((value) => mounted && setConfig(value))
      .catch(() => mounted && setOffline(true));
    return () => {
      mounted = false;
    };
  }, []);

  return <ConfigContext.Provider value={{ config, offline }}>{children}</ConfigContext.Provider>;
}

export function useConfig() {
  return useContext(ConfigContext);
}
