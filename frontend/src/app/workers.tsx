import { AccessGuard } from '../components/AccessGuard';
import { useFocusEffect } from 'expo-router';
import { showAlert } from '../utils/alerts';
import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme, createThemedStyles } from '../constants/theme';
import { api } from '../services/api';
import { useAuth, useSites } from '../context/store';
import { canManageWorkers, canDeleteWorker } from '../utils/permissions';
import { Worker } from '../types';
import { fmtMoney } from '../utils/format';
import { Badge, Button, Card, Empty, Field, ScreenGradient, Skeleton, TextInput } from '../components/ui';
import { NoActiveSite, ScreenHeader, SiteBar } from '../components/common';

const c = theme.colors;

export default function WorkersScreen(): React.ReactElement {
  return (
    <AccessGuard screen="Workers" screenLabel="Workers & Trades">
      <WorkersScreenContent />
    </AccessGuard>
  );
}

function WorkersScreenContent(): React.ReactElement {
  const {activeSiteId} = useSites();
  return <SiteWorkers key={activeSiteId}/>;
}
function SiteWorkers() {
  const list=React.useRef<FlatList<Worker>>(null);
  const [editing,setEditing]=useState<Worker|null>(null);
  const { user } = useAuth();
  const canManage = canManageWorkers(user?.role);
  const canDelete = canDeleteWorker(user?.role);
  const { activeSite, activeSiteId } = useSites();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [trade, setTrade] = useState('');
  const [phone, setPhone] = useState('');
  const [wage, setWage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!activeSiteId) {
      setLoading(false);
      return;
    }
    try {
      const { workers: w } = await api.getWorkers(activeSiteId);
      setWorkers(w);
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

  const openForm = (worker: Worker | null) => {
    setEditing(worker);
    setName(worker?.name || '');
    setTrade(worker?.trade || '');
    setPhone(worker?.phone || '');
    setWage(worker ? String(worker.dailyWage) : '');
    setShowForm(true);
    list.current?.scrollToOffset({offset:0,animated:true});
  };
  const saveWorker = async () => {
    if (!activeSiteId) return;
    if (!name.trim()) {
      showAlert('Missing name', 'Enter worker name.');
      return;
    }
    setBusy(true);
    try {
      const values = {
        name: name.trim(),
        trade: trade.trim(),
        phone: phone.trim(),
        dailyWage: Number(wage) || 0,
      };
      if (!Number.isFinite(Number(wage)) || Number(wage)<0) throw new Error('Enter a valid daily wage.');
      if (editing) await api.updateWorker(editing.id, values);
      else await api.createWorker({...values,siteId:activeSiteId});
      setEditing(null);
      setName('');
      setTrade('');
      setPhone('');
      setWage('');
      setShowForm(false);
      await load();
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not save worker');
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (w: Worker) => {
    try {
      await api.updateWorker(w.id, { active: !w.active });
      await load();
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not update');
    }
  };

  const remove = (w: Worker) => {
    showAlert('Remove worker', `Delete ${w.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteWorker(w.id);
            await load();
          } catch (e) {
            showAlert('Error', e instanceof Error ? e.message : 'Could not delete');
          }
        },
      },
    ]);
  };

  const activeCount = workers.filter((w) => w.active).length;

  return (
    <View style={{ flex: 1 }}>
      <ScreenGradient>
        <SafeAreaView style={{ flex: 1 }} edges={['top']}>
          <ScreenHeader
            title="Workers"
            subtitle={activeSite ? `${activeCount} active • ${activeSite.name}` : 'No site selected'}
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
              data={workers}
              keyExtractor={(w) => w.id}
              contentContainerStyle={{ padding: 20, paddingTop: 10, gap: 10, paddingBottom: 130 }}
              showsVerticalScrollIndicator={false}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} />}
              ListHeaderComponent={
                showForm ? (
                  <Card style={{ gap: 12, marginBottom: 4 }}>
                    <Text style={styles.formTitle}>{editing ? 'Edit worker' : 'Add worker'}</Text>
                    <Field label="Name">
                      <TextInput value={name} onChangeText={setName} placeholder="Full name" />
                    </Field>
                    <View style={styles.formRow}>
                      <View style={{ flex: 1 }}>
                        <Field label="Trade">
                          <TextInput value={trade} onChangeText={setTrade} placeholder="Mason" />
                        </Field>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Field label="Daily wage (₹)">
                          <TextInput value={wage} onChangeText={setWage} placeholder="0" keyboardType="numeric" />
                        </Field>
                      </View>
                    </View>
                    <Field label="Phone">
                      <TextInput value={phone} onChangeText={setPhone} placeholder="98xxxxxxxx" keyboardType="phone-pad" />
                    </Field>
                    <Button title={editing ? 'Save changes' : 'Add worker'} onPress={saveWorker} loading={busy} icon="checkmark" />
                  </Card>
                ) : undefined
              }
              renderItem={({ item }) => (
                <Card style={styles.row}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{item.name.slice(0, 1).toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.nameRow}>
                      <Text style={styles.wName}>{item.name}</Text>
                      {!item.active ? <Badge label="inactive" tone="neutral" /> : null}
                    </View>
                    <Text style={styles.wMeta}>
                      {item.trade || 'Worker'} • {fmtMoney(item.dailyWage)}/day
                    </Text>
                    {item.phone ? <Text style={styles.wPhone}>{item.phone}</Text> : null}
                  </View>
                  {canManage && (
                    <TouchableOpacity style={styles.iconBtn} onPress={() => toggleActive(item)}>
                      <Ionicons
                        name={item.active ? 'pause-circle-outline' : 'play-circle-outline'}
                        size={22}
                        color={c.accent}
                      />
                    </TouchableOpacity>
                  )}
                  {canManage && (
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Edit ${item.name}`} onPress={()=>openForm(item)} style={{padding:8}}>
                      <Ionicons name="pencil-outline" size={18} color={c.accent}/>
                    </TouchableOpacity>
                  )}
                  {canDelete && (
                    <TouchableOpacity style={styles.trash} onPress={() => remove(item)}>
                      <Ionicons name="trash-outline" size={18} color={c.danger} />
                    </TouchableOpacity>
                  )}
                </Card>
              )}
              ListEmptyComponent={
                loading ? (
                  <View style={{ gap: 10 }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={78} />)}</View>
                ) : (
                  <View style={{ paddingTop: 20 }}>
                    <Empty icon="people-outline" title="No workers" subtitle="Tap + to add workers to this site." />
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
  addBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', ...theme.shadow.soft },
  formTitle: { fontSize: 16, fontWeight: '800', color: c.text },
  formRow: { flexDirection: 'row', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 18, fontWeight: '800', color: c.accent },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wName: { fontSize: 15, fontWeight: '700', color: c.text },
  wMeta: { fontSize: 12, color: c.subtext, marginTop: 2 },
  wPhone: { fontSize: 12, color: c.muted, marginTop: 1 },
  iconBtn: { width: 38, height: 38, borderRadius: theme.radius.sm, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' },
  trash: { width: 38, height: 38, borderRadius: theme.radius.sm, backgroundColor: c.dangerSoft, alignItems: 'center', justifyContent: 'center' },
}));
