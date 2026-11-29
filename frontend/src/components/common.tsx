import { useDesktopLayout } from '../utils/layout';
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { theme, createThemedStyles } from '../constants/theme';
import { useSites } from '../context/store';
import { Empty } from './ui';
import { useAppTheme } from '../context/themeContext';
import { useDrawer } from '../context/drawerContext';

const c = theme.colors;

export function ScreenHeader({
  title,
  subtitle,
  right,
  badge,
  showMenu = true,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  badge?: string;
  showMenu?: boolean;
}): React.ReactElement {
  const desktop = useDesktopLayout();
  const { openDrawer } = useDrawer();
  const { colors: c, isDark } = useAppTheme();

  return (
    <View style={styles.header}>
      <View style={styles.headerLeftCol}>
        {showMenu && !desktop && (
          <TouchableOpacity
            style={styles.hamburgerBtn}
            onPress={openDrawer}
            activeOpacity={0.7}
            accessibilityLabel="Open navigation menu"
            accessibilityRole="button"
          >
            <View style={styles.hamburgerIconWrap}>
              <Ionicons name="menu" size={21} color={c.text} />
            </View>
          </TouchableOpacity>
        )}
        <View style={{ flex: 1 }}>
          {badge ? (
            <View style={styles.headerBadge}>
              <Ionicons name="construct-outline" size={11} color={c.accent} />
              <Text style={styles.headerBadgeText}>{badge.toUpperCase()}</Text>
            </View>
          ) : null}
          <Text style={styles.hTitle} numberOfLines={1}>{title}</Text>
          {subtitle ? <Text style={styles.hSub} numberOfLines={1}>{subtitle}</Text> : null}
        </View>
      </View>
      {right}
    </View>
  );
}

export function SiteBar(): React.ReactElement | null {
  const { sites, activeSiteId, setActiveSite } = useSites();
  const { isDark } = useAppTheme();
  if (sites.length === 0) return null;

  const toneOf = (status: string) =>
    status === 'active' ? c.success : status === 'paused' ? c.warning : c.muted;

  return (
    <View style={styles.siteBarWrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.siteBar}
      >
        {sites.map((s) => {
          const active = s.id === activeSiteId;
          return (
            <TouchableOpacity
              key={s.id}
              onPress={() => void setActiveSite(s.id)}
              activeOpacity={0.8}
              style={[styles.siteChip, active && styles.siteChipActive]}
            >
              {active ? (
                <LinearGradient
                  colors={['#0284C7', '#0369A1']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
              ) : (
                <LinearGradient
                  colors={
                    isDark
                      ? ['rgba(30, 41, 59, 0.85)', 'rgba(15, 23, 42, 0.75)']
                      : ['rgba(255, 255, 255, 0.82)', 'rgba(255, 255, 255, 0.52)']
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
              )}
              <View style={[styles.dot, { backgroundColor: active ? '#86EFAC' : toneOf(s.status) }]} />
              <Text
                style={[styles.siteChipText, active && styles.siteChipTextActive]}
                numberOfLines={1}
              >
                {s.name}
              </Text>
              {active ? <Ionicons name="checkmark-circle" size={14} color="#fff" /> : null}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function NoActiveSite(): React.ReactElement {
  return (
    <View style={{ paddingTop: 40 }}>
      <Empty
        icon="business-outline"
        title="No active project site"
        subtitle="Create a construction site or pick one from the project switcher above."
      />
    </View>
  );
}

const styles = createThemedStyles((c, isDark) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 12,
  },
  headerLeftCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hamburgerBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  hamburgerIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(255, 255, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.card,
  },
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  headerBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: c.accent,
    letterSpacing: 0.6,
  },
  hTitle: { fontSize: 26, fontWeight: '800', color: c.text, letterSpacing: -0.5 },
  hSub: { fontSize: 13, color: c.subtext, marginTop: 2, fontWeight: '500' },
  siteBarWrap: { paddingBottom: 6 },
  siteBar: { paddingHorizontal: 20, gap: 8, flexDirection: 'row' },
  siteChip: {
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: theme.radius.pill,
    borderWidth: 1.2,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.20)' : 'rgba(255, 255, 255, 0.85)',
    maxWidth: 210,
    ...theme.shadow.soft,
  },
  siteChipActive: {
    borderColor: 'rgba(2, 132, 199, 0.40)',
  },
  siteChipText: { fontSize: 13, fontWeight: '700', color: c.text, maxWidth: 140 },
  siteChipTextActive: { color: '#fff' },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
}));
