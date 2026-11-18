import React, { createContext, useContext, useState } from 'react';

export type NavScreenName =
  | 'Home'
  | 'Sites'
  | 'Sales'
  | 'Progress'
  | 'Attendance'
  | 'Materials'
  | 'Workers'
  | 'Brokers'
  | 'Reports'
  | 'Docs';

interface DrawerContextValue {
  isOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  currentScreen: NavScreenName;
  setCurrentScreen: (screen: NavScreenName) => void;
}

const DrawerContext = createContext<DrawerContextValue | null>(null);

export function DrawerProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const [currentScreen, setCurrentScreen] = useState<NavScreenName>('Home');

  const openDrawer = () => setIsOpen(true);
  const closeDrawer = () => setIsOpen(false);

  return (
    <DrawerContext.Provider
      value={{
        isOpen,
        openDrawer,
        closeDrawer,
        currentScreen,
        setCurrentScreen,
      }}
    >
      {children}
    </DrawerContext.Provider>
  );
}

export function useDrawer(): DrawerContextValue {
  const ctx = useContext(DrawerContext);
  if (!ctx) {
    // Graceful fallback if rendered outside provider
    return {
      isOpen: false,
      openDrawer: () => {},
      closeDrawer: () => {},
      currentScreen: 'Home',
      setCurrentScreen: () => {},
    };
  }
  return ctx;
}
