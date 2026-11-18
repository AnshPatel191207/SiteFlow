import { useDesktopLayout } from './src/layout';
import { DocumentPreview } from './src/components/DocumentPreview';
import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';

SplashScreen.preventAutoHideAsync().catch(() => {});
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import {
  createBottomTabNavigator,
  BottomTabNavigationProp,
} from '@react-navigation/bottom-tabs';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Ionicons } from '@expo/vector-icons';

import { theme } from './src/theme';
import { AppProviders, useAuth } from './src/store';
import { Loading, ScreenGradient } from './src/ui';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import SitesScreen from './src/screens/SitesScreen';
import ProgressScreen from './src/screens/ProgressScreen';
import AttendanceScreen from './src/screens/AttendanceScreen';
import MaterialsScreen from './src/screens/MaterialsScreen';
import SalesScreen from './src/screens/SalesScreen';
import WorkersScreen from './src/screens/WorkersScreen';
import BrokersScreen from './src/screens/BrokersScreen';
import ReportsScreen from './src/screens/ReportsScreen';
import DocsScreen from './src/screens/DocsScreen';

import { DrawerProvider, useDrawer, NavScreenName } from './src/drawerContext';
import { navigationRef, RootTabParamList } from './src/navigationRef';
import NavigationDrawer from './src/components/NavigationDrawer';
import { AccessGuard } from './src/components/AccessGuard';
import { ThemeProvider, useAppTheme } from './src/themeContext';

const linking = {
  prefixes: ['/'],
  config: {
    screens: {
      Home: 'dashboard',
      Sites: 'sites',
      Sales: 'sales',
      Progress: 'progress',
      Attendance: 'attendance',
      Materials: 'materials',
      Workers: 'workers',
      Brokers: 'brokers',
      Reports: 'reports',
      Docs: 'docs',
    },
  },
};

type TabParamList = RootTabParamList;

const Tab = createBottomTabNavigator<TabParamList>();

function HomeTab({
  navigation,
}: {
  navigation: BottomTabNavigationProp<TabParamList, 'Home'>;
}): React.ReactElement {
  return <HomeScreen navigate={(tab, section) => tab === 'Sales' ? navigation.navigate('Sales', { section: section || 'inventory', request: Date.now() }) : navigation.navigate(tab as Exclude<keyof TabParamList, 'Sales'>)} />;
}

function GuardedSites(): React.ReactElement {
  return (
    <AccessGuard screen="Sites" screenLabel="Projects & Sites">
      <SitesScreen />
    </AccessGuard>
  );
}

function GuardedSales(props: any): React.ReactElement {
  return (
    <AccessGuard screen="Sales" screenLabel="Sales & Inventory">
      <SalesScreen {...props} />
    </AccessGuard>
  );
}

function GuardedProgress(): React.ReactElement {
  return (
    <AccessGuard screen="Progress" screenLabel="Daily Progress">
      <ProgressScreen />
    </AccessGuard>
  );
}

function GuardedAttendance(): React.ReactElement {
  return (
    <AccessGuard screen="Attendance" screenLabel="Labor Attendance">
      <AttendanceScreen />
    </AccessGuard>
  );
}

function GuardedMaterials(): React.ReactElement {
  return (
    <AccessGuard screen="Materials" screenLabel="Material Stock">
      <MaterialsScreen />
    </AccessGuard>
  );
}

function GuardedWorkers(): React.ReactElement {
  return (
    <AccessGuard screen="Workers" screenLabel="Workers & Trades">
      <WorkersScreen />
    </AccessGuard>
  );
}

function GuardedBrokers(): React.ReactElement {
  return (
    <AccessGuard screen="Brokers" screenLabel="Brokers">
      <BrokersScreen />
    </AccessGuard>
  );
}

function GuardedReports(): React.ReactElement {
  return (
    <AccessGuard screen="Reports" screenLabel="Monthly Reports">
      <ReportsScreen />
    </AccessGuard>
  );
}

function GuardedDocs(): React.ReactElement {
  return (
    <AccessGuard screen="Docs" screenLabel="Drawings & Files">
      <DocsScreen />
    </AccessGuard>
  );
}

function Tabs(): React.ReactElement {
  const desktop = useDesktopLayout();
  const { setCurrentScreen } = useDrawer();
  const { isDark, colors } = useAppTheme();

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bgBottom }}>
      {desktop && <NavigationDrawer permanent />}
      <View style={{ flex: 1, minWidth: 0, maxWidth: desktop ? 1520 : undefined, marginHorizontal: 'auto' }}>
        <Tab.Navigator
          key={isDark ? 'dark' : 'light'}
          tabBar={() => null}
          screenOptions={{
            headerShown: false,
            tabBarStyle: { display: 'none' },
          }}
          screenListeners={{
            state: (e) => {
              const currentRouteName = e.data.state.routes[e.data.state.index]?.name as NavScreenName;
              if (currentRouteName) setCurrentScreen(currentRouteName);
            },
          }}
        >
          <Tab.Screen name="Home" component={HomeTab} />
          <Tab.Screen name="Sites" component={GuardedSites} />
          <Tab.Screen name="Sales" component={GuardedSales} />
          <Tab.Screen name="Progress" component={GuardedProgress} />
          <Tab.Screen name="Attendance" component={GuardedAttendance} />
          <Tab.Screen name="Materials" component={GuardedMaterials} />
          <Tab.Screen name="Workers" component={GuardedWorkers} />
          <Tab.Screen name="Brokers" component={GuardedBrokers} />
          <Tab.Screen name="Reports" component={GuardedReports} />
          <Tab.Screen name="Docs" component={GuardedDocs} />
        </Tab.Navigator>
      </View>
      {!desktop && <NavigationDrawer />}
      <DocumentPreview />
    </View>
  );
}

function Root(): React.ReactElement {
  const { user, booting } = useAuth();
  const { isDark, colors, mode } = useAppTheme();

  const navTheme = isDark
    ? {
      ...DarkTheme,
      colors: {
        ...DarkTheme.colors,
        background: 'transparent',
        card: colors.cardSolid,
      },
    }
    : {
      ...DefaultTheme,
      colors: {
        ...DefaultTheme.colors,
        background: 'transparent',
        card: colors.cardSolid,
      },
    };

  if (booting) {
    return (
      <View style={{ flex: 1 }}>
        <ScreenGradient>
          <Loading label="Loading SiteFlow…" />
        </ScreenGradient>
      </View>
    );
  }
  if (!user) return <LoginScreen />;
  return (
      <NavigationContainer ref={navigationRef} theme={navTheme} linking={linking}>
        <Tabs />
      </NavigationContainer>
      );
}

function MainApp(): React.ReactElement | null {
  const [fontsLoaded] = useFonts({...Ionicons.font});
  const {isDark} = useAppTheme();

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
              <Root />
            </DrawerProvider>
          </AppProviders>
        </SafeAreaProvider>
      </GestureHandlerRootView>
      );
}

      export default function App(): React.ReactElement {
  return (
      <ThemeProvider>
        <MainApp />
      </ThemeProvider>
      );
}
