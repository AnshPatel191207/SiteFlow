import { useFocusEffect } from '@react-navigation/native';
import { showAlert } from '../alerts';
import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme, createThemedStyles } from '../theme';
import { api } from '../api';
import { useAuth, useSites } from '../store';
import { canManageProgress, canDeleteProgress } from '../permissions';
import { ProgressEntry } from '../types';
import { fmtDate, todayStr } from '../format';
import { Button, Card, Empty, Field, ProgressBar, ScreenGradient, Skeleton, TextInput } from '../ui';
import { NoActiveSite, ScreenHeader, SiteBar } from '../components';

const c = theme.colors;

export default function ProgressScreen(): React.ReactElement {
  const { activeSiteId } = useSites();
  return <SiteProgress key={activeSiteId} />;
}

function SiteProgress() {
  const list = React.useRef<FlatList<ProgressEntry>>(null);
  const [editing, setEditing] = useState<ProgressEntry | null>(null);
  const { user } = useAuth();
  const canManage = canManageProgress(user?.role);
  const canDelete = canDeleteProgress(user?.role);
  const { activeSite, activeSiteId } = useSites();
  const [entries, setEntries] = useState<ProgressEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [stage, setStage] = useState('');
  const [pct, setPct] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!activeSiteId) {
      setLoading(false);
      return;
    }
    try {
      const { entries: e } = await api.getProgress(activeSiteId);
      setEntries(e);
    } catch (error) {
      showAlert('Could not load records', error instanceof Error ? error.message : 'Please refresh and try again.');
    } finally {
      setLoading(false);
    }
  }, [activeSiteId]);

  useFocusEffect(useCallback(() => {
    setLoading(true);
    void load();
  }, [load]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const submit = async () => {
    if (!activeSiteId) return;
    const p = Number(pct);
    if (!stage.trim() || !pct.trim() || !Number.isFinite(p) || p < 0 || p > 100) {
      showAlert('Incomplete', 'Enter a stage and a valid percent (0-100).');
      return;
    }
    setBusy(true);
    try {
      const values = { stage: stage.trim(), notes: notes.trim(), percentComplete: p };
      if (editing) await api.updateProgress(activeSiteId, editing.id, values);
      else await api.addProgress(activeSiteId, { ...values, date: todayStr() });
      setEditing(null);
      setStage('');
      setPct('');
      setNotes('');
      setShowForm(false);
      await load();
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not log progress');
    } finally {
      setBusy(false);
    }
  };

  const openForm = (entry: ProgressEntry | null) => {
    setEditing(entry);
    setStage(entry?.stage || '');
    setNotes(entry?.notes || '');
    setPct(entry ? String(entry.percentComplete) : '');
    setShowForm(true);
    list.current?.scrollToOffset({ offset: 0, animated: true });
  };
  const remove = (entry: ProgressEntry) => {
    showAlert('Delete progress entry?', entry.stage + ' · ' + fmtDate(entry.date), [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await api.deleteProgress(entry.siteId, entry.id);
            if (editing?.id === entry.id) setShowForm(false);
            await load();
          } catch (error) { showAlert('Delete failed', String(error)); }
        }
      },
    ]);
  };

  const latest = entries[0];

  return (
    <View style={{ flex: 1 }}>
      <ScreenGradient>
        <SafeAreaView style={{ flex: 1 }} edges={['top']}>
          <ScreenHeader
            title="Progress"
            subtitle={activeSite?.name || 'No site selected'}
            right={
              activeSiteId && canManage ? (
                <TouchableOpacity style={styles.addBtn} onPress={() => showForm ? setShowForm(false) : openForm(null)} activeOpacity={0.8}>
                  <Ionicons name={showForm ? 'close' : 'add'} size={22} color="#fff" />
                </TouchableOpacity>
              ) : undefined
            }
          />
          <SiteBar />

          {!activeSiteId ? (
            <NoActiveSite />
          ) : (
            <FlatList ref={list}
              data={entries}
              keyExtractor={(e) => e.id}
              contentContainerStyle={{ padding: 20, paddingTop: 10, gap: 12, paddingBottom: 130 }}
              showsVerticalScrollIndicator={false}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} />}
              ListHeaderComponent={
                <View style={{ gap: 12 }}>
                  {loading && entries.length === 0 ? (
                    <Skeleton height={120} />
                  ) : latest ? (
                    <Card>
                      <Text style={styles.overallLabel}>Overall completion</Text>
                      <View style={styles.pctRow}>
                        <Text style={styles.bigPct}>{latest.percentComplete}%</Text>
                        <Text style={styles.stageTag}>{latest.stage}</Text>
                      </View>
                      <View style={{ marginTop: 10 }}>
                        <ProgressBar value={latest.percentComplete} height={12} tone="accent" />
                      </View>
                      <Text style={styles.updated}>Updated {fmtDate(latest.date)}</Text>
                    </Card>
                  ) : null}

                  {showForm ? (
                    <Card style={{ gap: 14 }}>
                      <Text style={styles.formTitle}>{editing ? 'Edit progress · ' + fmtDate(editing.date) : "Log today’s progress"}</Text>
                      <Field label="Stage">
                        <TextInput value={stage} onChangeText={setStage} placeholder="e.g. Plastering" />
                      </Field>
                      <Field label="Percent complete" hint="0 to 100">
                        <TextInput value={pct} onChangeText={setPct} placeholder="0" keyboardType="number-pad" />
                      </Field>
                      <Field label="Notes">
                        <TextInput
                          value={notes}
                          onChangeText={setNotes}
                          placeholder="Optional notes"
                          multiline
                          style={{ minHeight: 70, textAlignVertical: 'top' }}
                        />
                      </Field>
                      <Button title="Save entry" onPress={submit} loading={busy} icon="checkmark" />
                    </Card>
                  ) : null}

                  {entries.length > 0 ? <Text style={styles.histTitle}>History</Text> : null}
                </View>
              }
              renderItem={({ item }) => (
                <Card style={styles.entryCard}>
                  <View style={styles.entryTop}>
                    <View style={styles.timeline}>
                      <View style={styles.dot} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.entryHead}>
                        <View style={styles.entryIdentity}>
                          <Text style={styles.entryStage}>{item.stage || 'Progress'}</Text>
                          <Text style={styles.entryDate}>{fmtDate(item.date)}</Text>
                        </View>
                        {canManage && (
                          <TouchableOpacity style={styles.recordAction} accessibilityRole="button"
                            accessibilityLabel={`Edit ${item.stage} progress`} onPress={() => openForm(item)}>
                            <Ionicons name="pencil-outline" size={17} color={c.subtext} />
                          </TouchableOpacity>
                        )}
                        {canDelete && (
                          <TouchableOpacity style={styles.recordAction} accessibilityRole="button"
                            accessibilityLabel={`Delete ${item.stage} progress`} onPress={() => remove(item)}>
                            <Ionicons name="trash-outline" size={17} color={c.danger} />
                          </TouchableOpacity>
                        )}
                      </View>
                      <View style={styles.entryMeter}>
                        <View style={{ flex: 1 }}><ProgressBar value={item.percentComplete} height={6} /></View>
                        <Text style={styles.entryPct}>{item.percentComplete}%</Text>
                      </View>
                      {item.notes ? <Text style={styles.entryNotes}>{item.notes}</Text> : null}
                    </View>
                  </View>
                </Card>
              )}
              ListEmptyComponent={
                loading ? undefined : (
                  <View style={{ paddingTop: 20 }}>
                    <Empty icon="trending-up-outline" title="No progress logged" subtitle="Tap + to record the first update." />
                  </View>
                )
              }
            />
          )}
        </SafeAreaView>
      </ScreenGradient>
    </View>
  );
}

const styles = createThemedStyles((c, isDark) => ({
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: c.accent,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.soft,
  },
  overallLabel: { fontSize: 13, color: c.subtext, fontWeight: '600' },
  pctRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  bigPct: { fontSize: 36, fontWeight: '800', color: c.accent, letterSpacing: -1 },
  stageTag: {
    fontSize: 13,
    fontWeight: '700',
    color: c.accent,
    backgroundColor: c.accentSoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: theme.radius.pill,
    overflow: 'hidden',
  },
  updated: { fontSize: 12, color: c.muted, marginTop: 10, fontWeight: '600' },
  formTitle: { fontSize: 16, fontWeight: '800', color: c.text },
  histTitle: { fontSize: 17, fontWeight: '800', color: c.text, marginTop: 4 },
  entryCard: { padding: 14 },
  entryTop: { flexDirection: 'row', gap: 12 },
  timeline: { alignItems: 'center', paddingTop: 4 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: c.accent },
  entryHead: { flexDirection: 'row', alignItems: 'center' },
  entryIdentity: { flex: 1, minWidth: 0, paddingRight: 8 },
  recordAction: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  entryMeter: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  entryStage: { fontSize: 15, fontWeight: '700', color: c.text },
  entryPct: { fontSize: 15, fontWeight: '800', color: c.accent },
  entryDate: { fontSize: 12, color: c.subtext, marginTop: 2 },
  entryNotes: { fontSize: 13, color: c.subtext, marginTop: 8, lineHeight: 18 },
}));
