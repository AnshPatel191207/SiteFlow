import { AccessGuard } from '../components/AccessGuard';
import { AttendanceCalendar } from '../components/AttendanceCalendar';
import { useFocusEffect } from 'expo-router';
import { showAlert } from '../utils/alerts';
import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme, createThemedStyles } from '../constants/theme';
import { api } from '../services/api';
import { useAuth, useSites } from '../context/store';
import { canMarkAttendance } from '../utils/permissions';
import { AttendanceRow, AttendanceStatus } from '../types';
import { fmtMoney } from '../utils/format';
import { Button, Card, Empty, ScreenGradient, Skeleton } from '../components/ui';
import { NoActiveSite, ScreenHeader, SiteBar } from '../components/common';

const c = theme.colors;

const OPTIONS: { key: AttendanceStatus; label: string; tone: string }[] = [
  { key: 'present', label: 'P', tone: c.success },
  { key: 'half_day', label: 'H', tone: c.warning },
  { key: 'absent', label: 'A', tone: c.danger },
  { key: 'leave', label: 'L', tone: c.subtext },
];

function tapFeedback() {
  if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

function localToday() {
  const d=new Date();
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}

export default function AttendanceScreen(): React.ReactElement {
  return (
    <AccessGuard screen="Attendance" screenLabel="Labor Attendance">
      <AttendanceScreenContent />
    </AccessGuard>
  );
}

function AttendanceScreenContent(): React.ReactElement {
  const { activeSite, activeSiteId } = useSites();
  const [date, setDate] = useState(localToday);
  return <DailySheet key={activeSiteId + date} {...{date,setDate}} />;
}
function DailySheet({date,setDate}:{date:string;setDate:(value:string)=>void}) {
  const { user } = useAuth();
  const canMark = canMarkAttendance(user?.role);
  const { activeSite, activeSiteId } = useSites();
  const changeDay = (value:string) => {
    if (value===date || saving) return;
    if (changed.length) showAlert('Discard unsaved attendance?', 'Switching days will discard the current edits.', [{text:'Cancel',style:'cancel'},{text:'Discard',onPress:()=>setDate(value)}]);
    else setDate(value);
  };
  const [sheet, setSheet] = useState<AttendanceRow[]>([]);
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [original, setOriginal] = useState<Record<string, AttendanceStatus | null>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!activeSiteId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { sheet: s } = await api.getAttendance(activeSiteId, date);
      setSheet(s);
      const map: Record<string, AttendanceStatus> = {};
      const orig: Record<string, AttendanceStatus | null> = {};
      s.forEach((row) => {
        if (row.status) map[row.workerId] = row.status;
        orig[row.workerId] = row.status;
      });
      setStatuses(map);
      setOriginal(orig);
    } catch (error) {
      showAlert('Could not load records', error instanceof Error ? error.message : 'Please refresh and try again.');
    } finally {
      setLoading(false);
    }
  }, [activeSiteId, date]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  const setStatus = (workerId: string, status: AttendanceStatus) => {
    tapFeedback();
    setStatuses((prev) => ({ ...prev, [workerId]: status }));
  };

  const markAll = (status: AttendanceStatus) => {
    tapFeedback();
    const map: Record<string, AttendanceStatus> = {};
    sheet.forEach((row) => (map[row.workerId] = status));
    setStatuses(map);
  };

  const changed = useMemo(
    () => sheet.filter((row) => (statuses[row.workerId] ?? null) !== (original[row.workerId] ?? null)),
    [sheet, statuses, original],
  );

  const wageCost = useMemo(() => {
    return sheet.reduce((sum, row) => {
      const st = statuses[row.workerId];
      if (st === 'present') return sum + row.dailyWage;
      if (st === 'half_day') return sum + row.dailyWage / 2;
      return sum;
    }, 0);
  }, [sheet, statuses]);

  const presentCount = useMemo(
    () => sheet.filter((r) => statuses[r.workerId] === 'present').length,
    [sheet, statuses],
  );

  const save = async () => {
    if (!activeSiteId || changed.length === 0) return;
    setSaving(true);
    try {
      for (const row of changed) {
        const st = statuses[row.workerId];
        if (st) await api.markAttendance(activeSiteId, row.workerId, date, st);
      }
      if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await load();
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not save attendance');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <ScreenGradient>
        <SafeAreaView style={{ flex: 1 }} edges={['top']}>
          <ScreenHeader title="Attendance" subtitle={activeSite?.name || 'No site selected'} />
          <SiteBar />

          {!activeSiteId ? (
            <NoActiveSite />
          ) : (
            <>
              <View style={styles.controls}>
                <AttendanceCalendar date={date} max={localToday()} select={changeDay} disabled={saving}/>
                <View style={styles.allRow}>
                  <Button title="All present" small variant="outline" icon="checkmark-done" onPress={() => markAll('present')} />
                  <Button title="All absent" small variant="outline" icon="close" onPress={() => markAll('absent')} />
                </View>
              </View>

              <FlatList
                data={sheet}
                keyExtractor={(r) => r.workerId}
                contentContainerStyle={{ padding: 20, paddingTop: 6, gap: 10, paddingBottom: 140 }}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                  const st = statuses[item.workerId];
                  return (
                    <Card style={styles.row}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.wName}>{item.name}</Text>
                        <Text style={styles.wMeta}>
                          {item.trade || 'Worker'} • {fmtMoney(item.dailyWage)}/day
                        </Text>
                      </View>
                      <View style={styles.seg}>
                        {OPTIONS.map((o) => {
                          const on = st === o.key;
                          return (
                            <TouchableOpacity
                              key={o.key}
                              disabled={!canMark}
                              style={[styles.segBtn, on && { backgroundColor: o.tone }, !canMark && { opacity: on ? 1 : 0.45 }]}
                              onPress={() => canMark && setStatus(item.workerId, o.key)}
                            >
                              <Text style={[styles.segLabel, on && { color: '#fff' }, !on && { color: o.tone }]}>
                                {o.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </Card>
                  );
                }}
                ListEmptyComponent={
                  loading ? (
                    <View style={{ gap: 10 }}>
                      {[0, 1, 2, 3].map((i) => (
                        <Skeleton key={i} height={72} />
                      ))}
                    </View>
                  ) : (
                    <View style={{ paddingTop: 20 }}>
                      <Empty
                        icon="people-outline"
                        title="No active workers"
                        subtitle="Add workers to this site from the Workers tab to mark attendance."
                      />
                    </View>
                  )
                }
              />

              {sheet.length > 0 ? (
                <View style={styles.sticky}>
                  <View style={styles.stickyInfo}>
                    <Text style={styles.stickyCost}>{fmtMoney(wageCost)}</Text>
                    <Text style={styles.stickyMeta}>
                      {presentCount}/{sheet.length} present • est. wage today
                    </Text>
                  </View>
                  {canMark ? (
                    <Button
                      title={changed.length ? `Save (${changed.length})` : 'Saved'}
                      onPress={save}
                      loading={saving}
                      disabled={changed.length === 0}
                      icon="save-outline"
                      variant="success"
                      style={{ paddingHorizontal: 22 }}
                    />
                  ) : (
                    <View style={{ paddingVertical: 8, paddingHorizontal: 12, backgroundColor: 'rgba(148, 163, 184, 0.15)', borderRadius: 8 }}>
                      <Text style={{ fontSize: 12, fontWeight: '600', color: c.subtext }}>View Only</Text>
                    </View>
                  )}
                </View>
              ) : null}
            </>
          )}
        </SafeAreaView>
      </ScreenGradient>
    </View>
  );
}

const styles = createThemedStyles((c, isDark) => ({
  controls: { paddingHorizontal: 20, paddingTop: 6, gap: 10 },
  dateChips: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.72)' : 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: c.cardBorder,
  },
  dateChipActive: { backgroundColor: c.accent, borderColor: c.accent },
  dateChipText: { fontSize: 13, fontWeight: '700', color: c.subtext },
  dateChipTextActive: { color: '#fff' },
  dateBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, marginLeft: 'auto' },
  dateBadgeText: { fontSize: 12, color: c.subtext, fontWeight: '700' },
  allRow: { flexDirection: 'row', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10 },
  wName: { fontSize: 15, fontWeight: '700', color: c.text },
  wMeta: { fontSize: 12, color: c.subtext, marginTop: 2 },
  seg: {
    flexDirection: 'row',
    backgroundColor: isDark ? 'rgba(148, 163, 184, 0.10)' : 'rgba(15, 42, 89, 0.05)',
    borderRadius: theme.radius.md,
    padding: 3,
    gap: 3,
  },
  segBtn: {
    width: 34,
    height: 34,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segLabel: { fontSize: 14, fontWeight: '800' },
  sticky: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: c.cardSolid,
    borderRadius: theme.radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: c.cardBorder,
    ...theme.shadow.card,
  },
  stickyInfo: { flex: 1 },
  stickyCost: { fontSize: 20, fontWeight: '800', color: c.text },
  stickyMeta: { fontSize: 12, color: c.subtext, marginTop: 1, fontWeight: '600' },
}));
