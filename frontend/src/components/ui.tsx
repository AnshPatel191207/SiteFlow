import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput as RNTextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../constants/theme';
import { useAppTheme } from '../context/themeContext';

export function showAlert(title: string, message?: string): void {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.alert) {
      window.alert(message ? `${title}\n\n${message}` : title);
    }
  } else {
    Alert.alert(title, message);
  }
}

const c = theme.colors;

export function ScreenGradient({ children }: { children: React.ReactNode }): React.ReactElement {
  const { isDark } = useAppTheme();
  return (
    <View style={StyleSheet.absoluteFill}>
      {/* Base Architectural Sky / Midnight Gradient */}
      <LinearGradient
        colors={isDark ? ['#0B1120', '#0F172A', '#020617'] : [c.bgTop, c.bgMid, c.bgBottom]}
        locations={[0, 0.38, 1]}
        style={StyleSheet.absoluteFill}
      />

      {children}
    </View>
  );
}

export function Card({
  children,
  style,
  onPress,
}: {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  onPress?: () => void;
}): React.ReactElement {
  const { isDark } = useAppTheme();
  const content = (
    <View style={[styles.card, isDark && styles.cardDark, style]}>
      {/* Frosted Glass Sheen Gradient */}
      <LinearGradient
        colors={
          isDark
            ? ['rgba(30, 41, 59, 0.90)', 'rgba(15, 23, 42, 0.80)']
            : ['rgba(255, 255, 255, 0.88)', 'rgba(255, 255, 255, 0.58)']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 0.6, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
  if (onPress)
    return (
      <Pressable onPress={onPress} style={({ pressed }) => (pressed ? { opacity: 0.88, transform: [{ scale: 0.99 }] } : undefined)}>
        {content}
      </Pressable>
    );
  return content;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  small,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'success' | 'danger' | 'ghost' | 'outline' | 'amber';
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  style?: ViewStyle;
}): React.ReactElement {
  const { isDark } = useAppTheme();
  const palette: Record<string, { bg: [string, string]; fg: string; border?: string }> = {
    primary: { bg: ['#0284C7', '#0369A1'], fg: '#fff' },
    amber: { bg: ['#F59E0B', '#D97706'], fg: '#fff' },
    success: { bg: ['#10B981', '#059669'], fg: '#fff' },
    danger: { bg: ['#EF4444', '#DC2626'], fg: '#fff' },
    ghost: { bg: ['transparent', 'transparent'], fg: c.accent },
    outline: isDark
      ? {
          bg: ['rgba(30, 41, 59, 0.85)', 'rgba(15, 23, 42, 0.75)'],
          fg: c.text,
          border: 'rgba(148, 163, 184, 0.22)',
        }
      : {
          bg: ['rgba(255,255,255,0.75)', 'rgba(255,255,255,0.50)'],
          fg: c.text,
          border: 'rgba(255,255,255,0.85)',
        },
  };
  const p = palette[variant] || palette.primary;
  const isDisabled = disabled || loading;
  const isGradient = variant !== 'ghost';

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.btn,
        small && styles.btnSmall,
        p.border ? { borderWidth: 1.2, borderColor: p.border } : null,
        isDisabled && { opacity: 0.5 },
        pressed && !isDisabled ? { opacity: 0.88, transform: [{ scale: 0.98 }] } : null,
        style,
      ]}
    >
      {isGradient ? (
        <LinearGradient
          colors={p.bg}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {loading ? (
        <ActivityIndicator color={p.fg} size="small" />
      ) : (
        <View style={styles.btnRow}>
          {icon ? <Ionicons name={icon} size={small ? 15 : 18} color={p.fg} /> : null}
          <Text style={[styles.btnText, small && { fontSize: 13 }, { color: p.fg }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}): React.ReactElement {
  const { colors: c } = useAppTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={[styles.fieldLabel, { color: c.text }]}>{label}</Text>
      {children}
      {hint ? <Text style={[styles.hint, { color: c.muted }]}>{hint}</Text> : null}
    </View>
  );
}

export function TextInput(props: TextInputProps): React.ReactElement {
  const { isDark, colors: c } = useAppTheme();
  return (
    <RNTextInput
      placeholderTextColor={c.muted}
      {...props}
      style={[
        styles.input,
        isDark && styles.inputDark,
        { color: isDark ? '#F8FAFC' : c.text },
        props.style,
      ]}
    />
  );
}

export function Badge({
  label,
  tone = 'neutral',
  icon,
}: {
  label: string;
  tone?: 'neutral' | 'accent' | 'success' | 'danger' | 'warning';
  icon?: keyof typeof Ionicons.glyphMap;
}): React.ReactElement {
  const { isDark, colors: c } = useAppTheme();
  const map: Record<string, { bg: string; fg: string; border: string }> = {
    neutral: {
      bg: isDark ? 'rgba(148,163,184,0.12)' : 'rgba(100,116,139,0.12)',
      fg: c.subtext,
      border: isDark ? 'rgba(148,163,184,0.22)' : 'rgba(100,116,139,0.20)',
    },
    accent: { bg: c.accentSoft, fg: c.accent, border: isDark ? 'rgba(56,189,248,0.30)' : 'rgba(2,132,199,0.25)' },
    success: { bg: c.successSoft, fg: c.success, border: isDark ? 'rgba(52,211,153,0.30)' : 'rgba(5,150,105,0.25)' },
    danger: { bg: c.dangerSoft, fg: c.danger, border: isDark ? 'rgba(248,113,113,0.30)' : 'rgba(220,38,38,0.25)' },
    warning: { bg: c.warningSoft, fg: c.warning, border: isDark ? 'rgba(251,191,36,0.30)' : 'rgba(217,119,6,0.25)' },
  };
  const s = map[tone] || map.neutral;
  return (
    <View style={[styles.badge, { backgroundColor: s.bg, borderColor: s.border }]}>
      {icon ? <Ionicons name={icon} size={11} color={s.fg} /> : null}
      <Text style={[styles.badgeText, { color: s.fg }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

export function ProgressBar({
  value,
  tone = 'accent',
  height = 9,
}: {
  value: number;
  tone?: 'accent' | 'success' | 'warning';
  height?: number;
}): React.ReactElement {
  const { isDark } = useAppTheme();
  const gradientColors: [string, string] =
    tone === 'success'
      ? ['#10B981', '#059669']
      : tone === 'warning'
        ? ['#F59E0B', '#D97706']
        : ['#38BDF8', '#0284C7'];
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View
      style={[
        styles.track,
        {
          height,
          borderRadius: height,
          backgroundColor: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.08)',
        },
      ]}
    >
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ width: `${pct}%`, height, borderRadius: height }}
      />
    </View>
  );
}

export function Empty({
  icon = 'file-tray-outline',
  title,
  subtitle,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
}): React.ReactElement {
  const { isDark, colors: c } = useAppTheme();
  return (
    <View style={styles.empty}>
      <View
        style={[
          styles.emptyIcon,
          {
            backgroundColor: isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(2, 132, 199, 0.12)',
            borderColor: isDark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(2, 132, 199, 0.20)',
          },
        ]}
      >
        <Ionicons name={icon} size={28} color={c.accent} />
      </View>
      <Text style={[styles.emptyTitle, { color: c.text }]}>{title}</Text>
      {subtitle ? <Text style={[styles.emptySub, { color: c.subtext }]}>{subtitle}</Text> : null}
    </View>
  );
}

export function Loading({ label }: { label?: string }): React.ReactElement {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={c.accent} size="large" />
      {label ? <Text style={[styles.loadingLabel, { color: c.subtext }]}>{label}</Text> : null}
    </View>
  );
}

export function Skeleton({ height = 80, style }: { height?: number; style?: ViewStyle }): React.ReactElement {
  const { isDark } = useAppTheme();
  return (
    <View
      style={[
        styles.skeleton,
        isDark && styles.skeletonDark,
        { height },
        style,
      ]}
    />
  );
}

export function SectionTitle({
  title,
  action,
}: {
  title: string;
  action?: React.ReactNode;
}): React.ReactElement {
  const { colors: c } = useAppTheme();
  return (
    <View style={styles.sectionRow}>
      <Text style={[styles.sectionTitle, { color: c.text }]}>{title}</Text>
      {action}
    </View>
  );
}

export function Divider(): React.ReactElement {
  const { colors: c } = useAppTheme();
  return <View style={[styles.divider, { backgroundColor: c.hairline }]} />;
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.40)',
    borderColor: 'rgba(255, 255, 255, 0.85)',
    borderTopColor: 'rgba(255, 255, 255, 0.95)',
    borderWidth: 1.2,
    borderRadius: theme.radius.lg,
    padding: 16,
    ...theme.shadow.card,
  },
  cardDark: {
    backgroundColor: 'rgba(15, 23, 42, 0.70)',
    borderColor: 'rgba(148, 163, 184, 0.16)',
    borderTopColor: 'rgba(148, 163, 184, 0.24)',
  },
  btn: {
    overflow: 'hidden',
    height: 48,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    ...theme.shadow.soft,
  },
  btnSmall: { height: 38, borderRadius: theme.radius.sm, paddingHorizontal: 12 },
  btnRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  btnText: { fontSize: 15, fontWeight: '700' },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: c.text },
  hint: { fontSize: 11, color: c.muted },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.90)',
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: c.text,
  },
  inputDark: {
    backgroundColor: 'rgba(30, 41, 59, 0.80)',
    borderColor: 'rgba(148, 163, 184, 0.20)',
    color: '#F8FAFC',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.3 },
  track: { backgroundColor: 'rgba(15, 23, 42, 0.08)', overflow: 'hidden', width: '100%' },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 36, gap: 10 },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: c.text },
  emptySub: { fontSize: 13, color: c.subtext, textAlign: 'center', maxWidth: 260, lineHeight: 19 },
  loading: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, gap: 12 },
  loadingLabel: { fontSize: 13, color: c.subtext, fontWeight: '600' },
  skeleton: {
    backgroundColor: 'rgba(255, 255, 255, 0.50)',
    borderColor: 'rgba(255, 255, 255, 0.70)',
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    width: '100%',
  },
  skeletonDark: {
    backgroundColor: 'rgba(30, 41, 59, 0.50)',
    borderColor: 'rgba(148, 163, 184, 0.12)',
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: c.text, letterSpacing: -0.2 },
  divider: { height: 1, backgroundColor: c.hairline, marginVertical: 12 },
});
