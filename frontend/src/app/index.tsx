import { showAlert } from '../utils/alerts';
import { useFocusEffect, router } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { theme, createThemedStyles } from '../constants/theme';
import { useAppTheme } from '../context/themeContext';
import { api } from '../services/api';
import { useAuth, useSites } from '../context/store';
import { CompanyKPIs, Payment, SiteOverview } from '../types';
import { fmtCompact, fmtDate, fmtMoney } from '../utils/format';
import {
  Badge,
  Card,
  Empty,
  ProgressBar,
  ScreenGradient,
  SectionTitle,
  Skeleton,
} from '../components/ui';
import { NoActiveSite, ScreenHeader, SiteBar } from '../components/common';
import { previewPaymentReceiptPdf } from '../services/pdf';
import { canAccessScreen, canViewFinancials, canManageMaterials, formatRoleLabel } from '../utils/permissions';
import { NavScreenName } from '../context/drawerContext';

const c = theme.colors;

interface Props {
  navigate?: (tab: string, section?: 'inventory' | 'bookings') => void;
}

const ROUTE_MAP: Record<string, string> = {
  Home: '/',
  Sites: '/sites',
  Sales: '/sales',
  Progress: '/progress',
  Attendance: '/attendance',
  Materials: '/materials',
  Workers: '/workers',
  Brokers: '/brokers',
  Reports: '/reports',
  Docs: '/docs',
};

const KPI_META: {
  key: keyof CompanyKPIs;
  destination: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone: string;
  money?: boolean;
  suffix?: string;
}[] = [
    { key: 'totalSites', destination: 'Sites', label: 'Total Sites', icon: 'business-outline', tone: c.accent },
    { key: 'activeSites', destination: 'Sites', label: 'Active Projects', icon: 'flash-outline', tone: c.success },
    { key: 'totalWorkers', destination: 'Workers', label: 'Site Labor', icon: 'people-outline', tone: c.accent },
    { key: 'attendancePct', destination: 'Attendance', label: 'Attendance', icon: 'checkmark-done-outline', tone: c.success, suffix: '%' },
    { key: 'totalBookingsValue', destination: 'Sales', label: 'Bookings', icon: 'pricetags-outline', tone: c.accent, money: true },
    { key: 'totalCollected', destination: 'Sales', label: 'Collected', icon: 'wallet-outline', tone: c.success, money: true },
    { key: 'outstanding', destination: 'Sales', label: 'Receivables', icon: 'time-outline', tone: c.warning, money: true },
    { key: 'lowStockCount', destination: 'Materials', label: 'Low Stock', icon: 'alert-circle-outline', tone: c.danger },
  ];

const QUICK: {
  tab: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone: string;
  bgGrad: [string, string];
}[] = [
    {
      tab: 'Attendance',
      label: 'Attendance',
      icon: 'checkmark-done-outline',
      tone: '#059669', // Emerald
      bgGrad: ['rgba(5, 150, 105, 0.18)', 'rgba(5, 150, 105, 0.05)'],
    },
    {
      tab: 'Materials',
      label: 'Materials',
      icon: 'cube-outline',
      tone: '#D97706', // Safety Amber / Construction materials
      bgGrad: ['rgba(217, 119, 6, 0.18)', 'rgba(217, 119, 6, 0.05)'],
    },
    {
      tab: 'Sales',
      label: 'Sales',
      icon: 'pricetags-outline',
      tone: '#0284C7', // Blueprint Cyan
      bgGrad: ['rgba(2, 132, 199, 0.18)', 'rgba(2, 132, 199, 0.05)'],
    },
    {
      tab: 'Progress',
      label: 'Progress',
      icon: 'trending-up-outline',
      tone: '#6366F1', // Milestone Indigo
      bgGrad: ['rgba(99, 102, 241, 0.18)', 'rgba(99, 102, 241, 0.05)'],
    },
  ];

export default function HomeScreen({ navigate: propNavigate }: Props): React.ReactElement {
  const navigate = (tab: string, section?: 'inventory' | 'bookings') => {
    if (propNavigate) {
      propNavigate(tab, section);
      return;
    }
    if (tab === 'Sales') {
      router.push({ pathname: '/sales', params: { section: section || 'inventory', request: String(Date.now()) } } as any);
    } else {
      router.push((ROUTE_MAP[tab] || '/') as any);
    }
  };
  const [gridWidth, setGridWidth] = useState(360);
  const { user, logout } = useAuth();
  const { activeSite, activeSiteId } = useSites();
  const { isDark } = useAppTheme();
  const [kpis, setKpis] = useState<CompanyKPIs | null>(null);
  const [overview, setOverview] = useState<SiteOverview | null>(null);
  const [inventoryStats, setInventoryStats] = useState<{ total: number; booked: number; available: number; blocked: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const allowedKpis = React.useMemo(() => {
    return KPI_META.filter((m) => {
      if (m.key === 'totalBookingsValue' || m.key === 'totalCollected' || m.key === 'outstanding') {
        return canViewFinancials(user?.role);
      }
      if (m.key === 'lowStockCount') {
        return canManageMaterials(user?.role);
      }
      return canAccessScreen(user?.role, m.destination as NavScreenName);
    });
  }, [user?.role]);

  const allowedQuick = React.useMemo(() => {
    const ALL_QUICK = [
      {
        tab: 'Attendance' as const,
        label: 'Attendance',
        icon: 'checkmark-done-outline' as const,
        tone: '#059669',
        bgGrad: ['rgba(5, 150, 105, 0.18)', 'rgba(5, 150, 105, 0.05)'] as [string, string],
      },
      {
        tab: 'Materials' as const,
        label: 'Materials',
        icon: 'cube-outline' as const,
        tone: '#D97706',
        bgGrad: ['rgba(217, 119, 6, 0.18)', 'rgba(217, 119, 6, 0.05)'] as [string, string],
      },
      {
        tab: 'Sales' as const,
        label: 'Sales',
        icon: 'pricetags-outline' as const,
        tone: '#0284C7',
        bgGrad: ['rgba(2, 132, 199, 0.18)', 'rgba(2, 132, 199, 0.05)'] as [string, string],
      },
      {
        tab: 'Progress' as const,
        label: 'Progress',
        icon: 'trending-up-outline' as const,
        tone: '#6366F1',
        bgGrad: ['rgba(99, 102, 241, 0.18)', 'rgba(99, 102, 241, 0.05)'] as [string, string],
      },
      {
        tab: 'Reports' as const,
        label: 'Reports',
        icon: 'bar-chart-outline' as const,
        tone: '#8B5CF6',
        bgGrad: ['rgba(139, 92, 246, 0.18)', 'rgba(139, 92, 246, 0.05)'] as [string, string],
      },
      {
        tab: 'Workers' as const,
        label: 'Workers',
        icon: 'people-outline' as const,
        tone: '#EC4899',
        bgGrad: ['rgba(236, 72, 153, 0.18)', 'rgba(236, 72, 153, 0.05)'] as [string, string],
      },
    ];
    return ALL_QUICK.filter((q) => canAccessScreen(user?.role, q.tab)).slice(0, 4);
  }, [user?.role]);

  const columns = gridWidth >= 1220 ? Math.min(8, Math.max(2, allowedKpis.length)) : gridWidth >= 620 ? Math.min(4, Math.max(2, allowedKpis.length)) : 2;
  const tileWidth = Math.floor((gridWidth - 40 - 10 * (columns - 1)) / columns);

  const load = useCallback(async () => {
    try {
      const [{ kpis: k }, ov, invRes] = await Promise.all([
        api.getOverview(),
        activeSiteId ? api.getSiteOverview(activeSiteId) : Promise.resolve(null),
        activeSiteId ? api.getInventory(activeSiteId) : Promise.resolve({ inventory: [] }),
      ]);
      setKpis(k);
      setOverview(ov);
      const inv = invRes?.inventory || [];
      setInventoryStats({
        total: inv.length, booked: inv.filter(u => u.status === 'booked' || u.status === 'registered').length,
        available: inv.filter(u => u.status === 'available').length, blocked: inv.filter(u => u.status === 'blocked').length
      });
    } catch (error) {
      showAlert("Dashboard could not load", error instanceof Error ? error.message : "Pull to refresh and try again.");
    } finally {
      setLoading(false);
    }
  }, [activeSiteId]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const getKpiValue = (key: keyof CompanyKPIs): number => {
    if (activeSiteId && overview) {
      if (key === 'attendancePct') {
        const w = overview.workers ?? 0;
        const pres = (overview.attendanceToday?.present ?? 0) + ((overview.attendanceToday?.half ?? 0) * 0.5);
        return w > 0 ? Math.round((pres / w) * 100) : (kpis?.attendancePct ?? 0);
      }
      if (key === 'totalWorkers') {
        return overview.workers ?? kpis?.totalWorkers ?? 0;
      }
      if (key === 'totalBookingsValue') {
        return overview.bookings?.value ?? kpis?.totalBookingsValue ?? 0;
      }
      if (key === 'totalCollected') {
        return overview.collected ?? kpis?.totalCollected ?? 0;
      }
      if (key === 'outstanding') {
        return overview.outstanding ?? kpis?.outstanding ?? 0;
      }
      if (key === 'lowStockCount') {
        return overview.lowStock?.length ?? kpis?.lowStockCount ?? 0;
      }
    }
    const val = kpis?.[key];
    return typeof val === 'number' && !Number.isNaN(val) ? val : 0;
  };

  const userInitial = user?.name ? user.name[0].toUpperCase() : 'U';
  const roleName = formatRoleLabel(user?.role).toUpperCase();

  const handleGenerateReceipt = async (p: Payment) => {
    try {
      let booking = overview?.recentBookings.find((b) => b.id === p.bookingId);
      if (!booking && activeSiteId) {
        const { bookings } = await api.getBookings(activeSiteId);
        booking = bookings.find((b) => b.id === p.bookingId);
      }
      const matchedBooking = booking || {
        id: p.bookingId,
        siteId: p.siteId,
        buyerName: 'Buyer',
        buyerPhone: '',
        unitRef: '',
        amount: p.amount,
        tokenAmount: 0,
        collected: p.amount,
        status: 'booked' as const,
        createdBy: 'system',
        createdAt: p.createdAt,
      };
      await previewPaymentReceiptPdf(p, matchedBooking, activeSite || undefined);
    } catch (err) {
      showAlert('Error', err instanceof Error ? err.message : 'Could not generate receipt');
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <ScreenGradient>
        <SafeAreaView style={{ flex: 1 }} edges={['top']}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 40 }}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} />}
          >
            {/* Architectural Header */}
            <ScreenHeader
              badge="SiteFlow • Construction ERP"
              title={`Hi, ${(() => { const first = user?.name?.split(' ')[0]; return !first || first.toLowerCase() === 'demo' ? 'Ansh' : first; })()}`}
              subtitle="Project Operations & Dashboard"
              right={
                <TouchableOpacity style={styles.userRolePill} accessibilityRole="button" accessibilityLabel="Account options"
                  onPress={() => showAlert(user?.name || 'Account', 'Log out of your account?', [
                    { text: 'Cancel', style: 'cancel' }, { text: 'Log out', onPress: () => void logout() }
                  ])}>
                  <View style={styles.userAvatar}>
                    <Text style={styles.userAvatarText}>{userInitial}</Text>
                  </View>
                  <Text style={styles.userRoleText}>{roleName}</Text>
                  <Ionicons name="chevron-down" size={13} color={c.subtext} />
                </TouchableOpacity>
              }
            />

            {/* Project Switcher Bar */}
            <SiteBar />

            {/* KPI Chips Row */}
            <View style={{ marginTop: 8 }}>
              <View style={styles.kpiRow} onLayout={event => setGridWidth(event.nativeEvent.layout.width)}>
                {loading && !kpis
                  ? allowedKpis.map((_, i) => <Skeleton key={i} height={55} style={{ width: tileWidth, borderRadius: 20 }} />)
                  : allowedKpis.map((m) => {
                    const raw = getKpiValue(m.key);
                    const val = m.money ? fmtCompact(raw) : `${raw}${m.suffix || ''}`;
                    return (
                      <TouchableOpacity accessibilityRole="button" accessibilityLabel={m.label} onPress={() => {
                        navigate(m.destination, m.destination === 'Sales' ? 'bookings' : undefined);
                      }} key={m.key} style={[styles.kpiChip, { width: tileWidth }]}>
                        <LinearGradient
                          colors={
                            isDark
                              ? ['rgba(30, 41, 59, 0.90)', 'rgba(15, 23, 42, 0.75)']
                              : ['rgba(255, 255, 255, 0.88)', 'rgba(255, 255, 255, 0.58)']
                          }
                          start={{ x: 0, y: 0 }}
                          end={{ x: 0.5, y: 1 }}
                          style={StyleSheet.absoluteFill}
                        />
                        <View style={[styles.kpiIcon, { backgroundColor: m.tone + '16', borderColor: m.tone + '30' }]}>
                          <Ionicons name={m.icon} size={17} color={m.tone} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.kpiValue} numberOfLines={1}>
                            {val}
                          </Text>
                          <Text style={styles.kpiLabel}>{m.label}</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
              </View>
            </View>

            <View style={styles.body}>
              {!activeSiteId ? (
                <NoActiveSite />
              ) : (
                <>
                  {/* Hero Active Project Card */}
                  <Card style={styles.heroProjectCard} onPress={() => navigate(canAccessScreen(user?.role, 'Progress') ? 'Progress' : 'Sites')}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <View style={styles.siteTitleRow}>
                          <View style={styles.siteIconBadge}>
                            <Ionicons name="business" size={16} color={c.accent} />
                          </View>
                          <Text style={styles.siteName} numberOfLines={1}>
                            {activeSite?.name}
                          </Text>
                        </View>
                        <Text style={styles.siteLoc}>
                          <Ionicons name="location-outline" size={13} color={c.subtext} />{' '}
                          {activeSite?.location || 'Unspecified location'}
                        </Text>
                      </View>
                      <Badge
                        label={activeSite?.status || 'active'}
                        tone={
                          activeSite?.status === 'active'
                            ? 'success'
                            : activeSite?.status === 'paused'
                              ? 'warning'
                              : 'neutral'
                        }
                      />
                    </View>

                    {/* Progress Section */}
                    <View style={styles.progressContainer}>
                      <View style={styles.rowBetween}>
                        <View style={styles.stageWrap}>
                          <Ionicons name="construct-outline" size={13} color={c.accent} />
                          <Text style={styles.progLabel}>
                            {overview?.progress?.stage ? `Phase: ${overview.progress.stage}` : 'Initial Phase'}
                          </Text>
                        </View>
                        <Text style={styles.progPct}>{overview?.progress?.percentComplete ?? 0}%</Text>
                      </View>
                      <View style={{ marginTop: 8 }}>
                        <ProgressBar value={overview?.progress?.percentComplete ?? 0} />
                      </View>
                    </View>

                    <Text style={[styles.kpiLabel, { marginTop: 6 }]}>
                      Crew {overview?.workers ?? 0} · Present {overview?.attendanceToday?.present ?? 0}
                      {canViewFinancials(user?.role) ? ` · Collected ${fmtCompact(overview?.collected ?? 0)}` : ''}
                    </Text>
                  </Card>

                  {/* Quick Actions Grid — Redesigned Glass Cards */}
                  <View style={styles.quickGrid}>
                    {allowedQuick.map((q) => (
                      <TouchableOpacity
                        key={q.tab}
                        style={styles.quickItem}
                        activeOpacity={0.78}
                        onPress={() => navigate(q.tab)}
                      >
                        <LinearGradient
                          colors={
                            isDark
                              ? ['rgba(30, 41, 59, 0.90)', 'rgba(15, 23, 42, 0.75)']
                              : ['rgba(255, 255, 255, 0.90)', 'rgba(255, 255, 255, 0.60)']
                          }
                          start={{ x: 0, y: 0 }}
                          end={{ x: 0.5, y: 1 }}
                          style={StyleSheet.absoluteFill}
                        />
                        <View style={[styles.quickIconWrap, { borderColor: q.tone + '33' }]}>
                          <LinearGradient
                            colors={q.bgGrad}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={StyleSheet.absoluteFill}
                          />
                          <Ionicons name={q.icon} size={22} color={q.tone} />
                        </View>
                        <Text style={styles.quickLabel} numberOfLines={1}>
                          {q.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {canAccessScreen(user?.role, 'Sales') && (
                    <Card onPress={() => navigate('Sales')} style={{ padding: 12 }}>
                      <View style={styles.rowBetween}><Text style={styles.siteName}>Inventory</Text><Ionicons name="chevron-forward" size={16} color={c.subtext} /></View>
                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                        {([['Total', inventoryStats?.total], ['Booked', inventoryStats?.booked], ['Remaining', inventoryStats?.available]] as const).map(([label, value]) =>
                          <View key={label} style={{ flex: 1 }}><Text style={styles.kpiValue}>{value ?? '—'}</Text><Text style={styles.kpiLabel}>{label}</Text></View>)}
                      </View>
                      {!!inventoryStats?.blocked && <Text style={styles.kpiLabel}>{inventoryStats.blocked} blocked</Text>}
                    </Card>
                  )}

                  {/* Low Stock Construction Alerts */}
                  {canManageMaterials(user?.role) && (
                    <>
                      <SectionTitle
                        title="Critical Stock Alerts"
                        action={
                          <TouchableOpacity onPress={() => navigate('Materials')} activeOpacity={0.7}>
                            <Text style={styles.link}>Manage Inventory</Text>
                          </TouchableOpacity>
                        }
                      />
                      {overview && overview.lowStock.length > 0 ? (
                        <Card style={{ gap: 10 }}>
                          {overview.lowStock.map((mt) => (
                            <View key={mt.id} style={styles.lowRow}>
                              <View style={styles.alertIconBubble}>
                                <Ionicons name="alert" size={16} color={c.danger} />
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text style={styles.itemTitle}>{mt.name}</Text>
                                <Text style={styles.itemSub}>
                                  {mt.stockQty} {mt.unit} left • Reorder threshold: {mt.reorderLevel} {mt.unit}
                                </Text>
                              </View>
                              <Badge label="REORDER" tone="danger" icon="alert-circle" />
                            </View>
                          ))}
                        </Card>
                      ) : (
                        <Card>
                          <Empty
                            icon="checkmark-done-circle-outline"
                            title="Material stock healthy"
                            subtitle="All construction materials are above safe reorder levels."
                          />
                        </Card>
                      )}
                    </>
                  )}

                  {/* Recent Payments / Milestone Collections */}
                  {canViewFinancials(user?.role) && (
                    <>
                      <SectionTitle
                        title="Recent Collections"
                        action={
                          <TouchableOpacity onPress={() => navigate('Sales')} activeOpacity={0.7}>
                            <Text style={styles.link}>All Payments</Text>
                          </TouchableOpacity>
                        }
                      />
                      {overview && overview.recentPayments.length > 0 ? (
                        <Card style={{ gap: 12 }}>
                          {overview.recentPayments.map((p) => (
                            <View key={p.id} style={styles.payRow}>
                              <View style={styles.payIcon}>
                                <Ionicons name="arrow-down" size={16} color={c.success} />
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text style={styles.itemTitle}>{fmtMoney(p.amount)}</Text>
                                <Text style={styles.itemSub}>
                                  {p.mode.toUpperCase()} • {fmtDate(p.date)}
                                  {p.bankName ? ` • ${p.bankName}` : ''}
                                  {p.bankBranch ? ` (${p.bankBranch})` : ''}
                                </Text>
                              </View>
                              <TouchableOpacity
                                style={styles.payReceiptBtn}
                                onPress={() => handleGenerateReceipt(p)}
                                activeOpacity={0.7}
                              >
                                <Ionicons name="receipt-outline" size={13} color="#800020" />
                                <Text style={styles.payReceiptText}>Receipt</Text>
                              </TouchableOpacity>
                              <View style={styles.paymentTag}>
                                <Text style={styles.paymentTagText}>INWARD</Text>
                              </View>
                            </View>
                          ))}
                        </Card>
                      ) : (
                        <Card>
                          <Empty
                            icon="wallet-outline"
                            title="No collections logged yet"
                            subtitle="Payments recorded for unit bookings will appear here."
                          />
                        </Card>
                      )}
                    </>
                  )}
                </>
              )}
            </View>
          </ScrollView>
        </SafeAreaView>
      </ScreenGradient>
    </View>
  );
}

const styles = createThemedStyles((c, isDark) => ({
  userRolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.pill,
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.75)',
    borderWidth: 1.2,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.20)' : 'rgba(255, 255, 255, 0.90)',
    ...theme.shadow.soft,
  },
  userAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: c.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#fff',
  },
  userRoleText: {
    fontSize: 10,
    fontWeight: '800',
    color: c.text,
    letterSpacing: 0.4,
  },
  kpiRow: {
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 10,
    flexDirection: 'row',
    paddingVertical: 4,
  },
  kpiChip: {
    overflow: 'hidden',
    borderWidth: 1.2,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(255, 255, 255, 0.85)',
    borderTopColor: isDark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(255, 255, 255, 0.95)',
    borderRadius: theme.radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 9,
    gap: 7,
    ...theme.shadow.soft,
  },
  kpiIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: { fontSize: 18, fontWeight: '800', color: c.text, letterSpacing: -0.3 },
  kpiLabel: { fontSize: 11, fontWeight: '600', color: c.subtext },
  body: { paddingHorizontal: 20, paddingTop: 16, gap: 14 },
  heroProjectCard: {
    padding: 12,
  },
  siteTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  siteIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(2, 132, 199, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.20)',
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  siteName: { fontSize: 18, fontWeight: '800', color: c.text, letterSpacing: -0.3, flexShrink: 1 },
  siteLoc: { fontSize: 12.5, color: c.subtext, marginTop: 4, fontWeight: '500' },
  progressContainer: {
    marginTop: 6,
    padding: 6,
    borderRadius: 14,
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.60)' : 'rgba(255, 255, 255, 0.45)',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(255, 255, 255, 0.70)',
  },
  stageWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  progLabel: { fontSize: 12.5, fontWeight: '600', color: c.subtext },
  progPct: { fontSize: 15, fontWeight: '800', color: c.accent },
  quickGrid: { flexDirection: 'row', gap: 10 },
  quickItem: {
    flex: 1,
    overflow: 'hidden',
    minHeight: 100,
    borderWidth: 1.2,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(255, 255, 255, 0.88)',
    borderTopColor: isDark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(255, 255, 255, 0.98)',
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...theme.shadow.soft,
  },
  quickIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 15,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  quickLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: c.text,
    textAlign: 'center',
  },
  link: { color: c.accent, fontWeight: '700', fontSize: 13 },
  lowRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  alertIconBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(220, 38, 38, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: { fontSize: 14, fontWeight: '700', color: c.text },
  itemSub: { fontSize: 12, color: c.subtext, marginTop: 2 },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  payIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(5, 150, 105, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentTag: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(5, 150, 105, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(5, 150, 105, 0.20)',
  },
  paymentTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: c.success,
    letterSpacing: 0.3,
  },
  payReceiptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: isDark ? 'rgba(128, 0, 32, 0.25)' : '#FFF1F2',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(128, 0, 32, 0.5)' : '#FECDD3',
    marginRight: 6,
  },
  payReceiptText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#800020',
  },
}));
