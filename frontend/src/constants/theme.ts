import { Platform, StyleSheet, type ViewStyle, type TextStyle, type ImageStyle } from 'react-native';

export const lightColors = {
  // Architectural background gradient stops
  bgTop: '#D6E6F7', // Crisp architectural sky daylight
  bgMid: '#E7F1FA', // Luminous frosted drafting mist
  bgBottom: '#F4F8FB', // Clean drafting studio surface

  // Modern glass surface tokens
  card: 'rgba(255, 255, 255, 0.70)',
  cardGlass: ['rgba(255, 255, 255, 0.88)', 'rgba(255, 255, 255, 0.58)'] as readonly [string, string],
  cardSolid: '#FFFFFF',
  cardBorder: 'rgba(255, 255, 255, 0.82)',
  cardBorderHighlight: 'rgba(255, 255, 255, 0.95)',
  hairline: 'rgba(15, 23, 42, 0.06)',

  // Primary Brand (Precision Blueprint Cyan / Engineering Cobalt)
  accent: '#0284C7',
  accentDark: '#0369A1',
  accentSoft: 'rgba(2, 132, 199, 0.12)',
  accentGlass: 'rgba(2, 132, 199, 0.16)',

  // Construction Safety & Status Accents
  amber: '#D97706', // High-visibility safety amber
  amberSoft: 'rgba(217, 119, 6, 0.12)',
  amberGlass: 'rgba(245, 158, 11, 0.18)',

  success: '#059669', // Completed / On-track emerald
  successSoft: 'rgba(5, 150, 105, 0.12)',
  successGlass: 'rgba(5, 150, 105, 0.18)',

  danger: '#DC2626', // Low stock / safety hazard red
  dangerSoft: 'rgba(220, 38, 38, 0.12)',
  dangerGlass: 'rgba(220, 38, 38, 0.18)',

  warning: '#D97706',
  warningSoft: 'rgba(217, 119, 6, 0.12)',

  // Architecture & Construction Typography
  text: '#0F172A', // Slate 900
  subtext: '#475569', // Slate 600
  muted: '#94A3B8', // Slate 400
  white: '#FFFFFF',
};

export const darkColors: typeof lightColors = {
  // Midnight blueprint background stops: Deep obsidian / interstellar slate
  bgTop: '#0B1120',      // Deep midnight navy
  bgMid: '#0F172A',      // Architectural obsidian slate
  bgBottom: '#020617',   // Deep space pitch

  // Modern dark glass surface tokens
  card: 'rgba(15, 23, 42, 0.75)',
  cardGlass: ['rgba(30, 41, 59, 0.88)', 'rgba(15, 23, 42, 0.78)'] as readonly [string, string],
  cardSolid: '#0F172A',
  cardBorder: 'rgba(148, 163, 184, 0.16)',
  cardBorderHighlight: 'rgba(56, 189, 248, 0.28)',
  hairline: 'rgba(148, 163, 184, 0.12)',

  // Primary Brand (Luminous Blueprint Cyan / Electric Sky)
  accent: '#38BDF8',       // Bright cyan for high contrast on dark
  accentDark: '#0284C7',
  accentSoft: 'rgba(56, 189, 248, 0.15)',
  accentGlass: 'rgba(56, 189, 248, 0.20)',

  // Construction Safety & Status Accents (Vibrant on dark)
  amber: '#FBBF24',
  amberSoft: 'rgba(251, 191, 36, 0.16)',
  amberGlass: 'rgba(251, 191, 36, 0.22)',

  success: '#34D399',      // Bright emerald
  successSoft: 'rgba(52, 211, 153, 0.16)',
  successGlass: 'rgba(52, 211, 153, 0.22)',

  danger: '#F87171',       // High-visibility coral red
  dangerSoft: 'rgba(248, 113, 113, 0.16)',
  dangerGlass: 'rgba(248, 113, 113, 0.22)',

  warning: '#FBBF24',
  warningSoft: 'rgba(251, 191, 36, 0.16)',

  // Architecture & Construction Typography for Dark Mode
  text: '#F8FAFC',        // Slate 50 (crisp high contrast)
  subtext: '#94A3B8',     // Slate 400 (refined secondary)
  muted: '#64748B',       // Slate 500 (subtle tertiary)
  white: '#FFFFFF',
};

export type ThemeColors = typeof lightColors;

let _activeDark = false;

export function isDarkThemeActive(): boolean {
  return _activeDark;
}

export function setActiveTheme(isDark: boolean): void {
  _activeDark = isDark;
}

// Dynamic Proxy for theme.colors - always reflects active theme palette
export const dynamicColors = new Proxy({} as ThemeColors, {
  get(_target, prop: string | symbol) {
    const palette = _activeDark ? darkColors : lightColors;
    return (palette as any)[prop];
  },
});

export const theme = {
  colors: dynamicColors,
  radius: { sm: 10, md: 14, lg: 18, xl: 24, pill: 999 },
  spacing: (n: number) => n * 4,
  shadow: {
    // Cross-platform shadow: safe on Android to avoid white opaque rectangular artifacts on semi-transparent glass
    card: Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.10,
        shadowRadius: 16,
      },
      android: {
        elevation: 0,
      },
      default: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.10,
        shadowRadius: 16,
      },
    }) as {
      shadowColor?: string;
      shadowOffset?: { width: number; height: number };
      shadowOpacity?: number;
      shadowRadius?: number;
      elevation?: number;
    },
    soft: Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 0,
      },
      default: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
    }) as {
      shadowColor?: string;
      shadowOffset?: { width: number; height: number };
      shadowOpacity?: number;
      shadowRadius?: number;
      elevation?: number;
    },
  },
  font: {
    title: { fontSize: 22, fontWeight: '800' as const, color: '#0F172A' },
    heading: { fontSize: 17, fontWeight: '800' as const, color: '#0F172A' },
    label: { fontSize: 14, fontWeight: '600' as const, color: '#0F172A' },
    body: { fontSize: 14, fontWeight: '500' as const, color: '#0F172A' },
    caption: { fontSize: 12, fontWeight: '500' as const, color: '#475569' },
    micro: { fontSize: 11, fontWeight: '600' as const, color: '#94A3B8' },
  },
} as const;

export type Theme = typeof theme;

/**
 * Creates dynamic, theme-reactive styles.
 * Evaluates lazily for both light and dark modes and returns a transparent proxy
 * that yields the active mode's StyleSheet values during render.
 */
export function createThemedStyles<T extends Record<string, ViewStyle | TextStyle | ImageStyle>>(
  factory: (colors: ThemeColors, isDark: boolean) => T
): T {
  let lightSheet: T | null = null;
  let darkSheet: T | null = null;

  return new Proxy({} as T, {
    get(_target, prop: string | symbol) {
      if (_activeDark) {
        if (!darkSheet) {
          darkSheet = StyleSheet.create(factory(darkColors, true));
        }
        return (darkSheet as any)[prop];
      } else {
        if (!lightSheet) {
          lightSheet = StyleSheet.create(factory(lightColors, false));
        }
        return (lightSheet as any)[prop];
      }
    },
  });
}
