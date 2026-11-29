import { AccessGuard } from '../components/AccessGuard';
import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme, createThemedStyles } from '../constants/theme';
import { useAppTheme } from '../context/themeContext';
import { api } from '../services/api';
import { useAuth, useSites } from '../context/store';
import { Site, SiteStatus } from '../types';
import { Badge, Button, Card, Empty, Field, ScreenGradient, TextInput, showAlert } from '../components/ui';
import { ScreenHeader } from '../components/common';
import { canManageSites, canDeleteSite } from '../utils/permissions';

const STATUSES: SiteStatus[] = ['active', 'paused', 'completed'];

export default function SitesScreen(): React.ReactElement {
  return (
    <AccessGuard screen="Sites" screenLabel="Projects & Sites">
      <SitesScreenContent />
    </AccessGuard>
  );
}

function SitesScreenContent(): React.ReactElement {
  const { isDark, colors: c } = useAppTheme();
  const { user } = useAuth();
  const { sites, activeSiteId, setActiveSite, refreshSites, removeSiteLocally, loading } = useSites();

  // Search & Filter
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<SiteStatus | 'all'>('all');
  const [refreshing, setRefreshing] = useState(false);

  // Add Site Form
  const [showAddForm, setShowAddForm] = useState(false);
  const [addName, setAddName] = useState('');
  const [addLocation, setAddLocation] = useState('');
  const [addUnits, setAddUnits] = useState('');
  const [addStatus, setAddStatus] = useState<SiteStatus>('active');
  const [addBusy, setAddBusy] = useState(false);

  // Edit Site Modal
  const [editingSite, setEditingSite] = useState<Site | null>(null);
  const [editName, setEditName] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editUnits, setEditUnits] = useState('');
  const [editStatus, setEditStatus] = useState<SiteStatus>('active');
  const [editBusy, setEditBusy] = useState(false);

  // Delete Site Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<Site | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const canManage = canManageSites(user?.role);
  const canDelete = canDeleteSite(user?.role);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshSites();
    setRefreshing(false);
  }, [refreshSites]);

  // Filtered Sites
  const filteredSites = useMemo(() => {
    return sites.filter((site) => {
      const matchesStatus = filterStatus === 'all' || site.status === filterStatus;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        site.name.toLowerCase().includes(q) ||
        (site.location && site.location.toLowerCase().includes(q));
      return matchesStatus && matchesSearch;
    });
  }, [sites, filterStatus, search]);

  // Status Counts
  const counts = useMemo(() => {
    return {
      all: sites.length,
      active: sites.filter((s) => s.status === 'active').length,
      paused: sites.filter((s) => s.status === 'paused').length,
      completed: sites.filter((s) => s.status === 'completed').length,
    };
  }, [sites]);

  // Create Site
  const handleCreate = async () => {
    if (!addName.trim()) {
      showAlert('Missing name', 'Please enter a site name.');
      return;
    }
    setAddBusy(true);
    try {
      const res = await api.createSite({
        name: addName.trim(),
        location: addLocation.trim(),
        status: addStatus,
        totalUnits: Number(addUnits) || 0,
      });
      setAddName('');
      setAddLocation('');
      setAddUnits('');
      setAddStatus('active');
      setShowAddForm(false);
      await refreshSites();
      if (!activeSiteId && res.site?.id) {
        await setActiveSite(res.site.id);
      }
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not create site');
    } finally {
      setAddBusy(false);
    }
  };

  // Open Edit Modal
  const openEdit = (site: Site) => {
    setEditingSite(site);
    setEditName(site.name);
    setEditLocation(site.location || '');
    setEditUnits(String(site.totalUnits || '0'));
    setEditStatus(site.status);
  };

  // Update Site
  const handleUpdate = async () => {
    if (!editingSite) return;
    if (!editName.trim()) {
      showAlert('Missing name', 'Please enter a site name.');
      return;
    }
    setEditBusy(true);
    try {
      await api.updateSite(editingSite.id, {
        name: editName.trim(),
        location: editLocation.trim(),
        totalUnits: Number(editUnits) || 0,
        status: editStatus,
      });
      setEditingSite(null);
      await refreshSites();
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not update site');
    } finally {
      setEditBusy(false);
    }
  };

  // Confirm Delete
  const handleDeleteConfirmed = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    const targetName = deleteTarget.name;
    setDeleteBusy(true);
    try {
      // 1. Instantly update UI optimistically
      removeSiteLocally(targetId);
      setDeleteTarget(null);

      // 2. Persist deletion in backend/localdb
      await api.deleteSite(targetId, true);

      // 3. Keep backend and active site state fully in sync
      await refreshSites();
    } catch (e) {
      await refreshSites();
      showAlert('Error', e instanceof Error ? e.message : 'Could not delete site');
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <ScreenGradient>
        <SafeAreaView style={{ flex: 1 }} edges={['top']}>
          <ScreenHeader
            title="Sites"
            subtitle={`${sites.length} project${sites.length === 1 ? '' : 's'} • ${counts.active} active`}
            right={
              canManage ? (
                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => setShowAddForm((s) => !s)}
                  activeOpacity={0.8}
                >
                  <Ionicons name={showAddForm ? 'close' : 'add'} size={22} color="#fff" />
                </TouchableOpacity>
              ) : undefined
            }
          />

          {/* Search & Filter Header Bar */}
          <View style={styles.filterBar}>
            <View style={styles.searchRow}>
              <Ionicons name="search-outline" size={17} color={c.subtext} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search sites by name or location…"
                style={styles.searchInput}
              />
              {search.length > 0 ? (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Ionicons name="close-circle" size={16} color={c.muted} />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Status Pills */}
            <View style={styles.statusPillsRow}>
              {(['all', 'active', 'paused', 'completed'] as const).map((st) => {
                const isActive = filterStatus === st;
                const count = counts[st];
                return (
                  <TouchableOpacity
                    key={st}
                    onPress={() => setFilterStatus(st)}
                    style={[styles.statusPill, isActive && styles.statusPillActive]}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.statusPillText, isActive && styles.statusPillTextActive]}>
                      {st === 'all' ? 'All' : st.charAt(0).toUpperCase() + st.slice(1)} ({count})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <FlatList
            data={filteredSites}
            keyExtractor={(s) => s.id}
            contentContainerStyle={{ padding: 20, paddingTop: 10, gap: 12, paddingBottom: 130 }}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} />}
            ListHeaderComponent={
              showAddForm && canManage ? (
                <Card style={{ gap: 14, marginBottom: 10 }}>
                  <View style={styles.modalHeaderRow}>
                    <View style={styles.modalTitleBadge}>
                      <Ionicons name="add-circle" size={18} color={c.accent} />
                      <Text style={styles.formTitle}>Add New Site</Text>
                    </View>
                    <TouchableOpacity onPress={() => setShowAddForm(false)}>
                      <Ionicons name="close" size={20} color={c.subtext} />
                    </TouchableOpacity>
                  </View>

                  <Field label="Site Name *">
                    <TextInput
                      value={addName}
                      onChangeText={setAddName}
                      placeholder="e.g. Sentora Heights, Kharod"
                    />
                  </Field>

                  <Field label="Location / Area">
                    <TextInput
                      value={addLocation}
                      onChangeText={setAddLocation}
                      placeholder="e.g. Vaishnodevi Circle, Ahmedabad"
                    />
                  </Field>

                  <Field label="Total Units">
                    <TextInput
                      value={addUnits}
                      onChangeText={setAddUnits}
                      placeholder="e.g. 120"
                      keyboardType="number-pad"
                    />
                  </Field>

                  <Field label="Status">
                    <View style={styles.segRow}>
                      {STATUSES.map((s) => (
                        <TouchableOpacity
                          key={s}
                          style={[styles.seg, addStatus === s && styles.segActive]}
                          onPress={() => setAddStatus(s)}
                          activeOpacity={0.8}
                        >
                          <Text style={[styles.segText, addStatus === s && styles.segTextActive]}>
                            {s}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </Field>

                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                    <Button
                      title="Cancel"
                      variant="outline"
                      onPress={() => setShowAddForm(false)}
                      style={{ flex: 1 }}
                    />
                    <Button
                      title="Create Site"
                      onPress={handleCreate}
                      loading={addBusy}
                      icon="checkmark"
                      style={{ flex: 1.5 }}
                    />
                  </View>
                </Card>
              ) : undefined
            }
            renderItem={({ item }) => {
              const active = item.id === activeSiteId;
              return (
                <Card
                  onPress={() => void setActiveSite(item.id)}
                  style={active ? styles.activeCard : undefined}
                >
                  <View style={styles.cardTop}>
                    <View style={{ flex: 1 }}>
                      <View style={styles.nameRow}>
                        <Text style={styles.siteName}>{item.name}</Text>
                        {active ? <Badge label="ACTIVE SITE" tone="accent" icon="checkmark-circle" /> : null}
                      </View>
                      <Text style={styles.loc}>
                        <Ionicons name="location-outline" size={13} color={c.subtext} /> {item.location || 'Location not specified'}
                      </Text>
                    </View>
                    <Badge
                      label={item.status}
                      tone={item.status === 'active' ? 'success' : item.status === 'paused' ? 'warning' : 'neutral'}
                    />
                  </View>

                  <View style={styles.cardBottom}>
                    <View style={styles.metaItem}>
                      <Ionicons name="grid-outline" size={14} color={c.subtext} />
                      <Text style={styles.metaText}>{item.totalUnits} units</Text>
                    </View>

                    <View style={styles.actionsRow}>
                      {!active ? (
                        <Button
                          title="Set active"
                          small
                          variant="outline"
                          onPress={() => void setActiveSite(item.id)}
                        />
                      ) : (
                        <View style={styles.activePill}>
                          <Ionicons name="radio-button-on" size={12} color={c.accent} />
                          <Text style={styles.activePillText}>Current</Text>
                        </View>
                      )}

                      {canManage ? (
                        <TouchableOpacity
                          style={styles.editBtn}
                          onPress={() => openEdit(item)}
                          activeOpacity={0.7}
                        >
                          <Ionicons name="create-outline" size={18} color={c.accent} />
                        </TouchableOpacity>
                      ) : null}

                      {canDelete ? (
                        <TouchableOpacity
                          style={styles.trash}
                          onPress={() => setDeleteTarget(item)}
                          activeOpacity={0.7}
                        >
                          <Ionicons name="trash-outline" size={18} color={c.danger} />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                </Card>
              );
            }}
            ListEmptyComponent={
              loading ? undefined : (
                <View style={{ paddingTop: 40 }}>
                  <Empty
                    icon="business-outline"
                    title={search || filterStatus !== 'all' ? 'No matching sites' : 'No sites yet'}
                    subtitle={
                      search || filterStatus !== 'all'
                        ? 'Try clearing your search or status filter.'
                        : canManage
                          ? 'Tap + at top to create your first construction site.'
                          : 'Ask an administrator or owner to create a site.'
                    }
                  />
                </View>
              )
            }
          />

          {/* EDIT SITE MODAL */}
          <Modal
            visible={editingSite !== null}
            transparent
            animationType="fade"
            onRequestClose={() => setEditingSite(null)}
          >
            <View style={styles.modalBackdrop}>
              <Card style={styles.modalCard}>
                <View style={styles.modalHeaderRow}>
                  <View style={styles.modalTitleBadge}>
                    <Ionicons name="create" size={18} color={c.accent} />
                    <Text style={styles.formTitle}>Edit Site</Text>
                  </View>
                  <TouchableOpacity onPress={() => setEditingSite(null)}>
                    <Ionicons name="close" size={22} color={c.subtext} />
                  </TouchableOpacity>
                </View>

                <Field label="Site Name *">
                  <TextInput
                    value={editName}
                    onChangeText={setEditName}
                    placeholder="Site name"
                  />
                </Field>

                <Field label="Location / Area">
                  <TextInput
                    value={editLocation}
                    onChangeText={setEditLocation}
                    placeholder="Location"
                  />
                </Field>

                <Field label="Total Units">
                  <TextInput
                    value={editUnits}
                    onChangeText={setEditUnits}
                    placeholder="0"
                    keyboardType="number-pad"
                  />
                </Field>

                <Field label="Status">
                  <View style={styles.segRow}>
                    {STATUSES.map((s) => (
                      <TouchableOpacity
                        key={s}
                        style={[styles.seg, editStatus === s && styles.segActive]}
                        onPress={() => setEditStatus(s)}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.segText, editStatus === s && styles.segTextActive]}>
                          {s}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </Field>

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                  <Button
                    title="Cancel"
                    variant="outline"
                    onPress={() => setEditingSite(null)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    title="Save Changes"
                    onPress={handleUpdate}
                    loading={editBusy}
                    icon="checkmark"
                    style={{ flex: 1.5 }}
                  />
                </View>
              </Card>
            </View>
          </Modal>

          {/* DELETE CONFIRMATION MODAL */}
          <Modal
            visible={deleteTarget !== null}
            transparent
            animationType="fade"
            onRequestClose={() => { if (!deleteBusy) setDeleteTarget(null); }}
          >
            <View style={styles.modalBackdrop}>
              <Card style={[styles.modalCard, { borderColor: c.dangerSoft, borderWidth: 1.5 }]}>
                <View style={styles.deleteModalHeader}>
                  <View style={styles.deleteIconCircle}>
                    <Ionicons name="warning-outline" size={28} color={c.danger} />
                  </View>
                  <Text style={styles.deleteModalTitle}>Delete Site?</Text>
                  <Text style={styles.deleteModalDesc}>
                    Are you sure you want to permanently delete{' '}
                    <Text style={{ fontWeight: '800', color: c.text }}>"{deleteTarget?.name}"</Text>?
                    {'\n\n'}
                    This action will remove the site and all its associated inventory, bookings, workers, materials, and records. This cannot be undone.
                  </Text>
                </View>

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                  <Button
                    title="Cancel"
                    variant="outline"
                    disabled={deleteBusy}
                    onPress={() => setDeleteTarget(null)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    title="Delete Site"
                    variant="danger"
                    loading={deleteBusy}
                    icon="trash-outline"
                    onPress={handleDeleteConfirmed}
                    style={{ flex: 1.3 }}
                  />
                </View>
              </Card>
            </View>
          </Modal>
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
  filterBar: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
    gap: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.70)' : 'rgba(255, 255, 255, 0.85)',
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : c.hairline,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    height: 38,
    fontSize: 13.5,
    color: c.text,
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
  statusPillsRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  statusPill: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: theme.radius.pill,
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.60)' : 'rgba(255, 255, 255, 0.70)',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.14)' : c.hairline,
  },
  statusPillActive: {
    backgroundColor: c.accent,
    borderColor: c.accent,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: c.subtext,
  },
  statusPillTextActive: {
    color: '#fff',
  },
  formTitle: { fontSize: 16, fontWeight: '800', color: c.text },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  modalTitleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  segRow: { flexDirection: 'row', gap: 8 },
  seg: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.70)' : 'rgba(255, 255, 255, 0.70)',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : c.hairline,
    alignItems: 'center',
  },
  segActive: { backgroundColor: c.accent, borderColor: c.accent },
  segText: { fontSize: 13, fontWeight: '700', color: c.subtext, textTransform: 'capitalize' },
  segTextActive: { color: '#fff' },
  activeCard: { borderColor: c.accent, borderWidth: 1.8 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  siteName: { fontSize: 17, fontWeight: '800', color: c.text },
  loc: { fontSize: 13, color: c.subtext, marginTop: 4 },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: isDark ? 'rgba(148, 163, 184, 0.12)' : c.hairline,
    paddingTop: 12,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 13, color: c.subtext, fontWeight: '600' },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: c.accentSoft,
  },
  activePillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: c.accent,
  },
  editBtn: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.sm,
    backgroundColor: c.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trash: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.sm,
    backgroundColor: c.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    gap: 14,
    padding: 22,
    borderRadius: theme.radius.xl,
  },
  deleteModalHeader: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  deleteIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: c.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteModalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: c.text,
  },
  deleteModalDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    color: c.subtext,
    textAlign: 'center',
  },
}));
