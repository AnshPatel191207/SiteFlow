import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { Slot, usePathname } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Ionicons } from '@expo/vector-icons';

import { useDesktopLayout } from '../utils/layout';
import { DocumentPreview } from '../components/DocumentPreview';
import NavigationDrawer from '../components/NavigationDrawer';
import { AppProviders, useAuth } from '../context/store';
import { DrawerProvider, useDrawer, NavScreenName } from '../context/drawerContext';
import { ThemeProvider, useAppTheme } from '../context/themeContext';
import { Loading, ScreenGradient } from '../components/ui';
import LoginScreen from './login';

SplashScreen.preventAutoHideAsync().catch(() => {});

const PATH_TO_SCREEN: Record<string, NavScreenName> = {
  '/': 'Home',
  '/dashboard': 'Home',
  '/sites': 'Sites',
  '/sales': 'Sales',
  '/progress': 'Progress',
  '/attendance': 'Attendance',
  '/materials': 'Materials',
  '/workers': 'Workers',
  '/brokers': 'Brokers',
  '/reports': 'Reports',
  '/docs': 'Docs',
};

function AppShell(): React.ReactElement {
  const { user, booting } = useAuth();
  const desktop = useDesktopLayout();
  const { colors } = useAppTheme();
  const { setCurrentScreen } = useDrawer();
  const pathname = usePathname();

  useEffect(() => {
    const screen = PATH_TO_SCREEN[pathname];
    if (screen) {
      setCurrentScreen(screen);
    }
  }, [pathname, setCurrentScreen]);

  if (booting) {
    return (
      <View style={{ flex: 1 }}>
        <ScreenGradient>
          <Loading label="Loading SiteFlow…" />
        </ScreenGradient>
      </View>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bgBottom }}>
      {desktop && <NavigationDrawer permanent />}
      <View style={{ flex: 1, minWidth: 0, maxWidth: desktop ? 1520 : undefined, marginHorizontal: 'auto' }}>
        <Slot />
      </View>
      {!desktop && <NavigationDrawer />}
      <DocumentPreview />
    </View>
  );
}

function MainApp(): React.ReactElement | null {
  const [fontsLoaded] = useFonts({ ...Ionicons.font });
  const { isDark } = useAppTheme();

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProviders>
          <DrawerProvider>
            <StatusBar style={isDark ? 'light' : 'dark'} />
            <AppShell />
          </DrawerProvider>
        </AppProviders>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default function RootLayout(): React.ReactElement {
  return (
    <ThemeProvider>
      <MainApp />
    </ThemeProvider>
  );
}
