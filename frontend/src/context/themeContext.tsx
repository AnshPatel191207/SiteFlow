import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  Appearance,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import {
  darkColors,
  lightColors,
  setActiveTheme,
  ThemeColors,
} from '../constants/theme';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeContextType {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  setMode: (mode: ThemeMode) => Promise<void>;
}

const STORAGE_KEY = '@siteflow_theme_mode';

function getWebScheme(): 'light' | 'dark' {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

const ThemeContext = createContext<ThemeContextType>({
  mode: 'system',
  isDark: false,
  colors: lightColors,
  setMode: async () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const rnColorScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [webScheme, setWebScheme] = useState<'light' | 'dark'>(getWebScheme);

  // Subscribe to live system appearance changes on Web
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => {
      setWebScheme(mql.matches ? 'dark' : 'light');
    };
    update();
    if (mql.addEventListener) {
      mql.addEventListener('change', update);
      return () => mql.removeEventListener('change', update);
    } else if ((mql as any).addListener) {
      (mql as any).addListener(update);
      return () => (mql as any).removeListener(update);
    }
  }, []);

  // Also subscribe to React Native Appearance changes on native devices
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      if (colorScheme) {
        setWebScheme(colorScheme === 'dark' ? 'dark' : 'light');
      }
    });
    return () => sub.remove();
  }, []);

  // Load persisted theme preference
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved === 'light' || saved === 'dark' || saved === 'system') {
          setModeState(saved);
        }
      } catch (err) {
        console.warn('Failed to load theme preference from storage:', err);
      }
    })();
  }, []);

  // Determine effective system color scheme
  const effectiveSystemScheme: 'light' | 'dark' =
    Platform.OS === 'web'
      ? webScheme
      : (rnColorScheme === 'dark' || Appearance.getColorScheme() === 'dark' ? 'dark' : 'light');

  const isDark = mode === 'system' ? effectiveSystemScheme === 'dark' : mode === 'dark';

  // Synchronously update the global active theme for proxy and StyleSheet factory
  setActiveTheme(isDark);
  useEffect(() => {
    setActiveTheme(isDark);
  }, [isDark]);

  const setMode = async (newMode: ThemeMode) => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
    if (newMode === 'system' && Platform.OS === 'web') {
      setWebScheme(getWebScheme());
    }
    setModeState(newMode);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, newMode);
    } catch (err) {
      console.warn('Failed to save theme preference to storage:', err);
    }
  };

  const activeColors = isDark ? darkColors : lightColors;

  return (
    <ThemeContext.Provider value={{ mode, isDark, colors: activeColors, setMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme(): ThemeContextType {
  return useContext(ThemeContext);
}

interface OptionDef {
  key: ThemeMode;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const THEME_OPTIONS: OptionDef[] = [
  { key: 'light', label: 'Light', icon: 'sunny-outline' },
  { key: 'dark', label: 'Dark', icon: 'moon-outline' },
  { key: 'system', label: 'System', icon: 'phone-portrait-outline' },
];

export function ThemeModeSelector(): React.ReactElement {
  const { mode, isDark, setMode, colors } = useAppTheme();

  return (
    <View
      style={[
        styles.selectorContainer,
        {
          backgroundColor: isDark ? 'rgba(15, 23, 42, 0.70)' : 'rgba(15, 23, 42, 0.05)',
          borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.08)',
        },
      ]}
    >
      {THEME_OPTIONS.map((opt) => {
        const isActive = mode === opt.key;
        return (
          <TouchableOpacity
            key={opt.key}
            onPress={() => void setMode(opt.key)}
            activeOpacity={0.8}
            style={[styles.segmentBtn, isActive && styles.segmentBtnActive]}
          >
            {isActive && (
              <LinearGradient
                colors={isDark ? ['#0284C7', '#0369A1'] : ['#FFFFFF', '#F8FAFC']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />
            )}
            <Ionicons
              name={opt.icon}
              size={14}
              color={
                isActive
                  ? isDark
                    ? '#FFFFFF'
                    : '#0284C7'
                  : isDark
                    ? '#94A3B8'
                    : '#64748B'
              }
            />
            <Text
              style={[
                styles.segmentText,
                {
                  color: isActive
                    ? isDark
                      ? '#FFFFFF'
                      : '#0F172A'
                    : isDark
                      ? '#94A3B8'
                      : '#64748B',
                  fontWeight: isActive ? '700' : '600',
                },
              ]}
            >
              {opt.key === 'system' && mode === 'system'
                ? `System (${isDark ? 'Dark' : 'Light'})`
                : opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  selectorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: 12,
    borderWidth: 1,
    gap: 3,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 9,
    gap: 5,
    overflow: 'hidden',
  },
  segmentBtnActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 1,
  },
  segmentText: {
    fontSize: 11.5,
  },
});
