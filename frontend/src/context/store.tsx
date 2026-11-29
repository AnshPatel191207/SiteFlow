import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, setToken, setUnauthorizedHandler } from '../services/api';
import { Site, User } from '../types';

const TOKEN_KEY = 'siteflow.token';
const SITE_KEY = 'siteflow.activeSiteId';

interface AuthCtx {
  user: User | null;
  token: string | null;
  booting: boolean;
  login: (email: string, password: string) => Promise<void>;
  loadDemoAndLogin: () => Promise<void>;
  register: (name: string, email: string, password: string, role: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthCtx | null>(null);

interface SiteCtx {
  sites: Site[];
  activeSite: Site | null;
  activeSiteId: string | null;
  loading: boolean;
  setActiveSite: (id: string) => Promise<void>;
  refreshSites: () => Promise<void>;
  removeSiteLocally: (id: string) => void;
}

const SiteContext = createContext<SiteCtx | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }): React.ReactElement {
  const [user, setUser] = useState<User | null>(null);
  const [token, setTok] = useState<string | null>(null);
  const [booting, setBooting] = useState(true);

  const [sites, setSites] = useState<Site[]>([]);
  const [activeSiteId, setActiveSiteId] = useState<string | null>(null);
  const [sitesLoading, setSitesLoading] = useState(false);

  const applyToken = useCallback((t: string | null) => {
    setTok(t);
    setToken(t);
  }, []);

  const logout = useCallback(async () => {
    applyToken(null);
    setUser(null);
    setSites([]);
    setActiveSiteId(null);
    await AsyncStorage.removeItem(TOKEN_KEY);
  }, [applyToken]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void logout();
    });
  }, [logout]);

  const refreshSites = useCallback(async () => {
    setSitesLoading(true);
    try {
      const { sites: list } = await api.getSites();
      const freshList = Array.isArray(list) ? [...list] : [];
      setSites(freshList);
      const savedId = await AsyncStorage.getItem(SITE_KEY);
      setActiveSiteId((current) => {
        const valid = (id: string | null) => Boolean(id && freshList.some((s) => s.id === id));
        let nextId: string | null = null;
        if (valid(current)) {
          nextId = current;
        } else if (valid(savedId)) {
          nextId = savedId;
        } else {
          const firstActive = freshList.find((s) => s.status === 'active') || freshList[0];
          nextId = firstActive ? firstActive.id : null;
        }
        if (nextId) {
          void AsyncStorage.setItem(SITE_KEY, nextId);
        } else {
          void AsyncStorage.removeItem(SITE_KEY);
        }
        return nextId;
      });
    } finally {
      setSitesLoading(false);
    }
  }, []);

  const removeSiteLocally = useCallback((id: string) => {
    setSites((prev) => prev.filter((s) => s.id !== id));
    setActiveSiteId((current) => (current === id ? null : current));
  }, []);

  // boot: restore token
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(TOKEN_KEY);
        if (saved) {
          applyToken(saved);
          const { user: me } = await api.me();
          setUser(me);
          await refreshSites();
        }
      } catch {
        await AsyncStorage.removeItem(TOKEN_KEY);
      } finally {
        setBooting(false);
      }
    })();
  }, [applyToken, refreshSites]);

  const finishLogin = useCallback(
    async (t: string, u: User) => {
      applyToken(t);
      setUser(u);
      await AsyncStorage.setItem(TOKEN_KEY, t);
      await refreshSites();
    },
    [applyToken, refreshSites],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const { token: t, user: u } = await api.login(email, password);
      await finishLogin(t, u);
    },
    [finishLogin],
  );

  const register = useCallback(
    async (name: string, email: string, password: string, role: string) => {
      const { token: t, user: u } = await api.register(name, email, password, role);
      await finishLogin(t, u);
    },
    [finishLogin],
  );

  const loadDemoAndLogin = useCallback(async () => {
    await api.seedDemo();
    const { token: t, user: u } = await api.login('owner@siteflow.app', 'demo1234');
    await finishLogin(t, u);
  }, [finishLogin]);

  const setActiveSite = useCallback(async (id: string) => {
    setActiveSiteId(id);
    await AsyncStorage.setItem(SITE_KEY, id);
  }, []);

  const authValue = useMemo<AuthCtx>(
    () => ({ user, token, booting, login, register, loadDemoAndLogin, logout }),
    [user, token, booting, login, register, loadDemoAndLogin, logout],
  );

  const activeSite = useMemo(
    () => sites.find((s) => s.id === activeSiteId) || null,
    [sites, activeSiteId],
  );

  const siteValue = useMemo<SiteCtx>(
    () => ({
      sites,
      activeSite,
      activeSiteId,
      loading: sitesLoading,
      setActiveSite,
      refreshSites,
      removeSiteLocally,
    }),
    [sites, activeSite, activeSiteId, sitesLoading, setActiveSite, refreshSites, removeSiteLocally],
  );

  return (
    <AuthContext.Provider value={authValue}>
      <SiteContext.Provider value={siteValue}>{children}</SiteContext.Provider>
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthCtx {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AppProviders');
  return ctx;
}

export function useSites(): SiteCtx {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSites must be used within AppProviders');
  return ctx;
}
