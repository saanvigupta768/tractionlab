import React, { createContext, useContext, useState, useEffect } from 'react';
import { AppProduct, UserRole, DemandScoreResult, User } from '../types';
import { api, isDemoModeActive } from '../api/client';

const EMPTY_APP: AppProduct = {
  id: '',
  owner_id: '',
  name: 'No Active Application',
  url: '',
  summary: 'Create or select an application to begin empirical demand testing.',
  target_user: '',
  features: [],
  price: 499,
  reachable_audience: 5000,
  margin: 0.60,
  status: 'draft',
  category: 'Productivity & SaaS',
  ad_impressions: 0,
  outreach_sent: 0,
  outreach_replies: 0,
  market_discussions: 0,
  competitor_count: 0,
};

interface AppContextType {
  activeApp: AppProduct;
  allApps: AppProduct[];
  userRole: UserRole;
  currentUser: User;
  isDemoMode: boolean;
  activeScore: DemandScoreResult | null;
  setActiveAppId: (id: string) => void;
  setUserRole: (role: UserRole) => void;
  setIsDemoMode: (isDemo: boolean) => void;
  addNewApp: (app: AppProduct) => void;
  updateActiveApp: (updated: Partial<AppProduct>) => void;
  refreshActiveScore: () => Promise<void>;
  reloadApps: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [allApps, setAllApps] = useState<AppProduct[]>(() => {
    const saved = localStorage.getItem('tractionlab_apps');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        // fallback to empty
      }
    }
    return [];
  });

  const [activeAppId, setActiveAppIdState] = useState<string>(() => {
    return localStorage.getItem('tractionlab_active_app_id') || '';
  });

  const [userRole, setUserRole] = useState<UserRole>('builder');
  const [currentUser, setCurrentUser] = useState<User>({
    id: 'user-builder-1',
    role: 'builder',
    name: 'Lead Product Builder',
    email: 'builder@tractionlab.io',
  });
  const [isDemoMode, setIsDemoMode] = useState<boolean>(isDemoModeActive());
  const [activeScore, setActiveScore] = useState<DemandScoreResult | null>(null);

  // Sync user profile when role changes
  useEffect(() => {
    api.getCurrentUser(userRole)
      .then((u) => {
        if (u) setCurrentUser(u);
      })
      .catch((err) => console.warn('Could not load current user:', err));
  }, [userRole]);

  // Sync apps with backend
  const reloadApps = async () => {
    try {
      const backendApps = await api.listApps();
      if (backendApps && Array.isArray(backendApps) && backendApps.length > 0) {
        setAllApps(backendApps);
        localStorage.setItem('tractionlab_apps', JSON.stringify(backendApps));
        if (!activeAppId || !backendApps.some((a) => a.id === activeAppId)) {
          setActiveAppIdState(backendApps[0].id);
          localStorage.setItem('tractionlab_active_app_id', backendApps[0].id);
        }
      }
    } catch (err) {
      console.warn('[AppContext] Unable to load apps from backend:', err);
    }
  };

  useEffect(() => {
    reloadApps();
  }, []);

  const activeApp = allApps.find((a) => a.id === activeAppId) || allApps[0] || EMPTY_APP;

  // Refresh active score from backend API whenever activeApp changes
  const refreshActiveScore = async () => {
    if (!activeApp.id) {
      setActiveScore(null);
      return;
    }
    try {
      const res = await api.getPublicListing(activeApp.id);
      if (res && res.score) {
        setActiveScore(res.score);
      }
    } catch {
      try {
        const score = await api.computeScore(activeApp.id);
        setActiveScore(score);
      } catch {
        setActiveScore(null);
      }
    }
  };

  useEffect(() => {
    refreshActiveScore();
  }, [activeApp.id]);

  const setActiveAppId = (id: string) => {
    setActiveAppIdState(id);
    localStorage.setItem('tractionlab_active_app_id', id);
  };

  const addNewApp = (newApp: AppProduct) => {
    const updated = [newApp, ...allApps];
    setAllApps(updated);
    setActiveAppId(newApp.id);
    localStorage.setItem('tractionlab_apps', JSON.stringify(updated));

    // Also persist to backend
    api.createApp(newApp).catch((err: unknown) => {
      console.warn('[AppContext] Error syncing new app to backend', err);
    });
  };

  const updateActiveApp = (updated: Partial<AppProduct>) => {
    const updatedList = allApps.map((a) => (a.id === activeApp.id ? { ...a, ...updated } : a));
    setAllApps(updatedList);
    localStorage.setItem('tractionlab_apps', JSON.stringify(updatedList));

    // Also persist to backend
    api.updateApp(activeApp.id, updated).catch((err: unknown) => {
      console.warn('[AppContext] Error syncing app update to backend', err);
    });
  };

  return (
    <AppContext.Provider
      value={{
        activeApp,
        allApps,
        userRole,
        currentUser,
        isDemoMode,
        activeScore,
        setActiveAppId,
        setUserRole,
        setIsDemoMode,
        addNewApp,
        updateActiveApp,
        refreshActiveScore,
        reloadApps,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};
