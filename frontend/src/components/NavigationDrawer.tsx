import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { theme, createThemedStyles } from '../theme';
import { useDrawer, NavScreenName } from '../drawerContext';
import { navigate } from '../navigationRef';
import { useAuth, useSites } from '../store';
import { useAppTheme } from '../themeContext';
import { canAccessScreen } from '../permissions';

const c = theme.colors;
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = Math.min(330, Math.floor(SCREEN_WIDTH * 0.84));

interface NavItemDef {
  key: NavScreenName;
  label: string;
  sublabel: string;
  icon: keyof typeof Ionicons.glyphMap;
  badge?: string;
  badgeTone?: 'accent' | 'success' | 'amber';
}

const PRIMARY_NAV_ITEMS: NavItemDef[] = [
  {
    key: 'Home',
    label: 'Dashboard',
    sublabel: 'KPIs, Financials & Overview',
    icon: 'home',
  },
  {
    key: 'Sites',
    label: 'Projects & Sites',
    sublabel: 'Portfolio & Site Selection',
    icon: 'business',
  },
  {
    key: 'Sales',
    label: 'Sales & Inventory',
    sublabel: 'Flats, Shops, Bookings & Leads',
    icon: 'pricetags',
    badge: 'Santora',
    badgeTone: 'accent',
  },
  { key: 'Brokers', label: 'Brokers', sublabel: 'Partners, leads & commissions', icon: 'people' },
  { key: 'Reports', label: 'Monthly Reports', sublabel: 'Project activity & PDF exports', icon: 'bar-chart' },
];

const SITE_OPS_NAV_ITEMS: NavItemDef[] = [
  {
    key: 'Progress',
    label: 'Daily Progress',
    sublabel: 'Stages, Milestones & Timeline',
    icon: 'trending-up',
  },
  {
    key: 'Attendance',
    label: 'Labor Attendance',
    sublabel: 'Muster Roll & Daily Wages',
    icon: 'checkmark-done',
  },
  {
    key: 'Materials',
    label: 'Material Stock',
    sublabel: 'Cement, Steel & Site Inventory',
    icon: 'cube',
  },
  {
    key: 'Workers',
    label: 'Workers & Trades',
    sublabel: 'Masons, Plumbers & Subcontractors',
    icon: 'people',
  },
  {
    key: 'Docs',
    label: 'Drawings & Files',
    sublabel: 'Architectural Plans & Approvals',
    icon: 'folder-open',
  },
];

export default function NavigationDrawer({ permanent = false }: { permanent?: boolean }): React.ReactElement | null {
  const { isOpen, closeDrawer, currentScreen, setCurrentScreen } = useDrawer();
  const { user, logout } = useAuth();
  const { activeSite } = useSites();
  const { isDark, mode, setMode } = useAppTheme();
  const nextMode = mode === 'system' ? 'light' : mode === 'light' ? 'dark' : 'system';
  const insets = useSafeAreaInsets();

  const animSlide = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const animFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const useNative = Platform.OS !== 'web';
    if (isOpen) {
      Animated.parallel([
        Animated.timing(animSlide, {
          toValue: 0,
          duration: 260,
          useNativeDriver: useNative,
        }),
        Animated.timing(animFade, {
          toValue: 1,
          duration: 240,
          useNativeDriver: useNative,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(animSlide, {
          toValue: -DRAWER_WIDTH,
          duration: 200,
          useNativeDriver: useNative,
        }),
        Animated.timing(animFade, {
          toValue: 0,
          duration: 180,
          useNativeDriver: useNative,
        }),
      ]).start();
    }
  }, [isOpen, animSlide, animFade]);

  if (!permanent && !isOpen && (animFade as any)._value === 0) {
    // Hidden and settled
    return null;
  }

  const handleSelectScreen = (screenName: NavScreenName) => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setCurrentScreen(screenName);
    closeDrawer();
    navigate(screenName);
  };

  const handleLogout = async () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    closeDrawer();
    await logout();
  };

  const userInitial = user?.name ? user.name[0].toUpperCase() : 'U';
  const roleName = user?.role ? user.role.toUpperCase() : 'STAFF';

  const panel = (
        <Animated.View
          style={[
            styles.drawerWrap,
            {
              width: permanent ? 252 : DRAWER_WIDTH,
              transform: permanent ? [] : [{ translateX: animSlide }],
            },
          ]}
        >
          <LinearGradient
            colors={
              isDark
                ? ['#0B1120', '#0F172A', '#020617']
                : ['#FFFFFF', '#F8FAFC', '#EFF6FF']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          <SafeAreaView style={styles.drawerInner} edges={['top', 'bottom']}>
            {/* Drawer Header */}
            <View style={styles.drawerHeader}>
              <View style={styles.brandRow}>
                <View style={styles.logoBadge}>
                  <Image
                    source={isDark ? require('../../assets/icon.png') : require('../../assets/icon-light.png')}
                    style={styles.logoImage}
                    resizeMode="cover"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.brandTitle}>SiteFlow</Text>
                  <Text style={styles.brandSubtitle}>Construction ERP</Text>
                </View>
              </View>

              <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Theme: ${mode}. Switch to ${nextMode}`}
                style={[styles.closeBtn,{marginRight: permanent ? 0 : 6}]} onPress={() => void setMode(nextMode)}>
                <Ionicons name={mode === 'system' ? 'desktop-outline' : mode === 'light' ? 'sunny-outline' : 'moon-outline'} size={20} color={c.subtext}/>
              </TouchableOpacity>
              {!permanent && <TouchableOpacity
                onPress={closeDrawer}
                style={styles.closeBtn}
                activeOpacity={0.7}
                accessibilityLabel="Close navigation menu"
              >
                <Ionicons name="close" size={20} color={isDark ? '#94A3B8' : c.subtext} />
              </TouchableOpacity>}
            </View>

            {/* Active Project Ribbon */}
            <TouchableOpacity
              style={styles.activeProjectCard}
              onPress={() => handleSelectScreen('Sites')}
              activeOpacity={0.8}
            >
              <View style={styles.activeProjectIndicator}>
                <View style={styles.pulseDot} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.activeProjectOverline}>ACTIVE PROJECT</Text>
                <Text style={styles.activeProjectName} numberOfLines={1}>
                  {activeSite?.name || 'No Project Selected'}
                </Text>
                <Text style={styles.activeProjectLocation} numberOfLines={1}>
                  {activeSite?.location || 'Tap to switch site'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={c.accent} />
            </TouchableOpacity>

            {/* Scrollable Navigation Items */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.navScrollContent}
            >
              {/* Section 1: Main Operations */}
              {PRIMARY_NAV_ITEMS.filter((item) => canAccessScreen(user?.role, item.key)).length > 0 && (
                <>
                  <Text style={styles.navSectionHeading}>OPERATIONS</Text>
                  <View style={styles.navGroup}>
                    {PRIMARY_NAV_ITEMS.filter((item) => canAccessScreen(user?.role, item.key)).map((item) => {
                      const isActive = currentScreen === item.key;
                      const iconName = (isActive ? item.icon : `${item.icon}-outline`) as keyof typeof Ionicons.glyphMap;

                      return (
                        <TouchableOpacity
                          key={item.key}
                          onPress={() => handleSelectScreen(item.key)}
                          style={[styles.navItem, isActive && styles.navItemActive]}
                          activeOpacity={0.75}
                        >
                          {isActive && (
                            <LinearGradient
                              colors={
                                isDark
                                  ? ['rgba(56, 189, 248, 0.18)', 'rgba(56, 189, 248, 0.05)']
                                  : ['rgba(2, 132, 199, 0.14)', 'rgba(2, 132, 199, 0.04)']
                              }
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 0 }}
                              style={StyleSheet.absoluteFill}
                            />
                          )}
                          <View style={[styles.navIconBox, isActive && styles.navIconBoxActive]}>
                            <Ionicons
                              name={iconName}
                              size={19}
                              color={isActive ? c.accent : c.subtext}
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>
                                {item.label}
                              </Text>
                              {item.badge && (
                                <View style={styles.itemBadge}>
                                  <Text style={styles.itemBadgeText}>{item.badge}</Text>
                                </View>
                              )}
                            </View>
                            <Text style={styles.navSublabel} numberOfLines={1}>
                              {item.sublabel}
                            </Text>
                          </View>
                          {isActive && <View style={styles.activeBar} />}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}

              {/* Section 2: Site Management */}
              {SITE_OPS_NAV_ITEMS.filter((item) => canAccessScreen(user?.role, item.key)).length > 0 && (
                <>
                  <Text style={styles.navSectionHeading}>SITE MANAGEMENT</Text>
                  <View style={styles.navGroup}>
                    {SITE_OPS_NAV_ITEMS.filter((item) => canAccessScreen(user?.role, item.key)).map((item) => {
                      const isActive = currentScreen === item.key;
                      const iconName = (isActive ? item.icon : `${item.icon}-outline`) as keyof typeof Ionicons.glyphMap;

                      return (
                        <TouchableOpacity
                          key={item.key}
                          onPress={() => handleSelectScreen(item.key)}
                          style={[styles.navItem, isActive && styles.navItemActive]}
                          activeOpacity={0.75}
                        >
                          {isActive && (
                            <LinearGradient
                              colors={
                                isDark
                                  ? ['rgba(56, 189, 248, 0.18)', 'rgba(56, 189, 248, 0.05)']
                                  : ['rgba(2, 132, 199, 0.14)', 'rgba(2, 132, 199, 0.04)']
                              }
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 0 }}
                              style={StyleSheet.absoluteFill}
                            />
                          )}
                          <View style={[styles.navIconBox, isActive && styles.navIconBoxActive]}>
                            <Ionicons
                              name={iconName}
                              size={19}
                              color={isActive ? c.accent : c.subtext}
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>
                              {item.label}
                            </Text>
                            <Text style={styles.navSublabel} numberOfLines={1}>
                              {item.sublabel}
                            </Text>
                          </View>
                          {isActive && <View style={styles.activeBar} />}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}

            </ScrollView>

            {/* Drawer Footer: User Profile & Logout */}
            <View style={styles.drawerFooter}>
              <View style={styles.userProfileRow}>
                <View style={styles.userAvatar}>
                  <Text style={styles.userAvatarText}>{userInitial}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.userName} numberOfLines={1}>
                    {user?.name || 'Administrator'}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 1 }}>
                    <View style={styles.userRolePill}>
                      <Text style={styles.userRoleText}>{roleName}</Text>
                    </View>
                    <Text style={styles.userEmail} numberOfLines={1}>
                      {user?.email || ''}
                    </Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                onPress={handleLogout}
                style={styles.logoutBtn}
                activeOpacity={0.75}
              >
                <Ionicons name="log-out-outline" size={18} color={c.danger} />
                <Text style={styles.logoutText}>Sign Out</Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </Animated.View>
  );
  if (permanent) return panel;
  return (
    <Modal
      transparent
      visible={isOpen}
      animationType="none"
      onRequestClose={closeDrawer}
      statusBarTranslucent
    >
      <View style={styles.modalRoot}>
        {/* Backdrop */}
        <Animated.View style={[styles.backdrop, { opacity: animFade }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeDrawer} />
        </Animated.View>

        {/* Sliding Drawer Body */}
        {panel}
      </View>
    </Modal>
  );
}

const styles = createThemedStyles((c, isDark) => ({
  modalRoot: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  drawerWrap: {
    height: '100%',
    backgroundColor: isDark ? '#0B1120' : '#FFFFFF',
    borderRightWidth: 1.2,
    borderRightColor: isDark ? 'rgba(56, 189, 248, 0.18)' : 'rgba(2, 132, 199, 0.14)',
    overflow: 'hidden',
    ...theme.shadow.card,
  },
  drawerInner: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.06)',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: isDark ? '#0C172B' : '#FFFFFF',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(56, 189, 248, 0.30)' : 'rgba(2, 132, 199, 0.20)',
    ...theme.shadow.card,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: c.text,
    letterSpacing: -0.3,
  },
  brandSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    color: c.subtext,
    letterSpacing: 0.1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeProjectCard: {
    marginHorizontal: 14,
    marginTop: 12,
    marginBottom: 8,
    padding: 12,
    borderRadius: 14,
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.95)',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(56, 189, 248, 0.22)' : 'rgba(2, 132, 199, 0.22)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...theme.shadow.card,
  },
  activeProjectIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: isDark ? 'rgba(52, 211, 153, 0.18)' : 'rgba(5, 150, 105, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: c.success,
  },
  activeProjectOverline: {
    fontSize: 9,
    fontWeight: '800',
    color: c.accent,
    letterSpacing: 0.8,
  },
  activeProjectName: {
    fontSize: 14,
    fontWeight: '800',
    color: c.text,
    marginTop: 1,
  },
  activeProjectLocation: {
    fontSize: 11,
    color: c.subtext,
  },
  navScrollContent: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 20,
  },
  navSectionHeading: {
    fontSize: 10,
    fontWeight: '800',
    color: c.muted,
    letterSpacing: 0.8,
    marginTop: 14,
    marginBottom: 6,
    paddingHorizontal: 8,
  },
  navGroup: {
    gap: 4,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 12,
    gap: 12,
    overflow: 'hidden',
  },
  navItemActive: {
    backgroundColor: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(2, 132, 199, 0.08)',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(2, 132, 199, 0.2)',
  },
  navIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIconBoxActive: {
    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
    ...theme.shadow.card,
  },
  navLabel: {
    fontSize: 13.5,
    fontWeight: '600',
    color: c.text,
  },
  navLabelActive: {
    fontWeight: '800',
    color: isDark ? '#38BDF8' : c.accentDark,
  },
  navSublabel: {
    fontSize: 10.5,
    color: c.subtext,
    marginTop: 1,
  },
  activeBar: {
    width: 4,
    height: 18,
    borderRadius: 2,
    backgroundColor: c.accent,
  },
  itemBadge: {
    backgroundColor: isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(2, 132, 199, 0.12)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  itemBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: isDark ? '#38BDF8' : c.accentDark,
  },
  appearanceSection: {
    marginTop: 14,
    paddingHorizontal: 6,
    gap: 8,
  },
  appearanceHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 6,
  },
  appearanceHeading: {
    fontSize: 10,
    fontWeight: '800',
    color: c.muted,
    letterSpacing: 0.8,
  },
  drawerFooter: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.06)',
    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.75)',
    gap: 10,
  },
  userProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  userAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(2, 132, 199, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: isDark ? 'rgba(56, 189, 248, 0.28)' : 'rgba(2, 132, 199, 0.25)',
  },
  userAvatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: isDark ? '#38BDF8' : c.accentDark,
  },
  userName: {
    fontSize: 13,
    fontWeight: '700',
    color: c.text,
  },
  userRolePill: {
    backgroundColor: isDark ? 'rgba(148, 163, 184, 0.15)' : 'rgba(15, 23, 42, 0.06)',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  userRoleText: {
    fontSize: 9,
    fontWeight: '800',
    color: c.subtext,
    letterSpacing: 0.3,
  },
  userEmail: {
    fontSize: 11,
    color: c.muted,
    flexShrink: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: isDark ? 'rgba(248, 113, 113, 0.12)' : 'rgba(220, 38, 38, 0.06)',
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '700',
    color: c.danger,
  },
}));
