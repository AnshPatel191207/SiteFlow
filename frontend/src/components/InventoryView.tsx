import { OccupationInput } from './OccupationInput';
import { File as ExpoFile } from 'expo-file-system';
import { showAlert } from '../utils/alerts';
import { useDesktopLayout, desktopDialog, desktopOverlay } from '../utils/layout';
import { mobileError, panError } from '../utils/phone';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput as RNTextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { theme, createThemedStyles } from '../constants/theme';
import { useAppTheme } from '../context/themeContext';
import { useAuth } from '../context/store';
import { canManageInventory, canDeleteInventory } from '../utils/permissions';
import { api } from '../services/api';
import { FlatShopImportRow, FlatShopInventory } from '../types';
import { fmtMoney } from '../utils/format';
import { Badge, Button, Card, Empty, Field, TextInput } from './ui';
import { parseFlatShopXlsx } from '../services/xlsx';
import { previewUnitAgreementPdf, previewUnitDeedPdf } from '../services/pdf';
import { InventoryFloorPlan } from './InventoryFloorPlan';

const c = theme.colors;

const BLOCKS = ['all', 'A', 'B', 'C', 'D', 'E', 'F'] as const;
const TYPES = [
  { key: 'all', label: 'All Units' },
  { key: 'flat', label: 'Flats', icon: 'business-outline' as const },
  { key: 'shop', label: 'Shops', icon: 'storefront-outline' as const },
];
const STATUSES: Array<{ key: string; label: string; tone: 'neutral' | 'success' | 'accent' | 'warning' | 'danger' }> = [
  { key: 'all', label: 'All Status', tone: 'neutral' },
  { key: 'available', label: 'Available', tone: 'success' },
  { key: 'booked', label: 'Booked', tone: 'accent' },
  { key: 'registered', label: 'Registered', tone: 'warning' },
  { key: 'blocked', label: 'Blocked', tone: 'danger' },
];

export interface InventoryViewProps {
  siteId: string;
  siteName: string;
  onInventoryUpdated: () => Promise<void>;
  onBookUnit?: (unit: FlatShopInventory) => void;
}

export default function InventoryView({ siteId, siteName, onBookUnit, onInventoryUpdated }: InventoryViewProps): React.ReactElement {
  const desktop = useDesktopLayout();
  const { isDark } = useAppTheme();
  const { user } = useAuth();
  const canManage = canManageInventory(user?.role);
  const canDelete = canDeleteInventory(user?.role);
  const [inventory, setInventory] = useState<FlatShopInventory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [layout, setLayout] = useState<'cards' | 'floors'>('floors');

  // Filters
  const [search, setSearch] = useState('');
  const [selectedBlock, setSelectedBlock] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<'all' | 'flat' | 'shop'>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // Expanded directions map (unitId -> boolean)
  const [expandedDirections, setExpandedDirections] = useState<Record<string, boolean>>({});

  // Modals
  const [selectedUnit, setSelectedUnit] = useState<FlatShopInventory | null>(null);
  const [statusTargetUnit, setStatusTargetUnit] = useState<FlatShopInventory | null>(null);
  const [statusBusy, setStatusBusy] = useState(false);

  // Import / Add
  const [showImportModal, setShowImportModal] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState('');

  // Add Unit Form Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({
    block: 'A',
    floor: '1st Floor',
    unitNo: '',
    plotAreaSqmt: '',
    builtUpAreaSqmt: '',
    reraCarpetAreaSqmt: '',
    washBalconyAreaSqmt: '',
    openTerraceSqmt: '',
    saleDeedAmount: '',
    east: '',
    west: '',
    north: '',
    south: '',
    isShop: false,
  });
  const [addBusy, setAddBusy] = useState(false);

  // Edit Unit Form Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTargetUnit, setEditTargetUnit] = useState<FlatShopInventory | null>(null);
  const [editForm, setEditForm] = useState({
    block: 'A',
    floor: '1st Floor',
    unitNo: '',
    plotAreaSqmt: '',
    builtUpAreaSqmt: '',
    reraCarpetAreaSqmt: '',
    washBalconyAreaSqmt: '',
    openTerraceSqmt: '',
    saleDeedAmount: '',
    east: '',
    west: '',
    north: '',
    south: '',
    isShop: false,
    status: 'available' as FlatShopInventory['status'],
  });
  const [editBusy, setEditBusy] = useState(false);

  // Legal Doc Generation State
  const [docUnitTarget, setDocUnitTarget] = useState<FlatShopInventory | null>(null);
  const [docBuyerName, setDocBuyerName] = useState('');
  const [docBuyerPhone, setDocBuyerPhone] = useState('');
  const [docPan, setDocPan] = useState('');
  const [docAge, setDocAge] = useState('૪૦');
  const [docOccupation, setDocOccupation] = useState('વેપાર / નોકરી');
  const [docAddress, setDocAddress] = useState('અમદાવાદ, ગુજરાત');
  const [docBusy, setDocBusy] = useState(false);

  const openUnitDocModal = (unit: FlatShopInventory) => {
    setDocUnitTarget(unit);
    setDocBuyerName('');
    setDocBuyerPhone('');
    setDocPan('');
    setDocAge('૪૦');
    setDocOccupation('વેપાર / નોકરી');
    setDocAddress('અમદાવાદ, ગુજરાત');
  };

  const handleGenerateUnitDoc = async (kind: 'agreement' | 'deed') => {
    if (!docUnitTarget) return;
    setDocBusy(true);
    try {
      const overrides = {
        buyerName: docBuyerName.trim() || undefined,
        buyerPhone: docBuyerPhone.trim() || undefined,
        buyerPan: docPan.trim() || undefined,
        buyerAge: docAge.trim() || undefined,
        buyerOccupation: docOccupation.trim() || undefined,
        buyerAddress: docAddress.trim() || undefined,
      };
      if (kind === 'agreement') {
        await previewUnitAgreementPdf(docUnitTarget, { id: siteId, name: siteName } as any, overrides);
      } else {
        await previewUnitDeedPdf(docUnitTarget, { id: siteId, name: siteName } as any, overrides);
      }
      setDocUnitTarget(null);
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not generate document');
    } finally {
      setDocBusy(false);
    }
  };

  const loadData = useCallback(async () => {
    if (!siteId) return;
    try {
      const res = await api.getInventory(siteId);
      setInventory(res.inventory || []);
    } catch (e) {
      console.warn('Error loading inventory:', e);
    } finally {
      setLoading(false);
    }
  }, [siteId]);

  useEffect(() => {
    setLoading(true);
    void loadData();
  }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  // Filtered List
  const filteredList = useMemo(() => {
    return inventory.filter((item) => {
      // Block
      if (selectedBlock !== 'all' && item.block.toUpperCase() !== selectedBlock.toUpperCase()) {
        return false;
      }
      // Type
      if (selectedType === 'flat' && item.isShop) return false;
      if (selectedType === 'shop' && !item.isShop) return false;
      // Status
      if (selectedStatus !== 'all' && item.status !== selectedStatus) return false;
      // Search
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const cleanQ = q.replace(/[\s\-_]/g, '');
        const unitClean = item.unitNo.toLowerCase().replace(/[\s\-_]/g, '');
        const detailClean = (item.detail || '').toLowerCase().replace(/[\s\-_]/g, '');

        const matchesUnit = item.unitNo.toLowerCase().includes(q) || unitClean.includes(cleanQ);
        const matchesDetail = detailClean.includes(cleanQ);
        const matchesBlock = `block ${item.block.toLowerCase()}`.includes(q);
        const matchesFloor = item.floor.toLowerCase().includes(q);
        const matchesEast = item.east && item.east.toLowerCase().includes(q);
        const matchesWest = item.west && item.west.toLowerCase().includes(q);
        const matchesNorth = item.north && item.north.toLowerCase().includes(q);
        const matchesSouth = item.south && item.south.toLowerCase().includes(q);
        if (!matchesUnit && !matchesDetail && !matchesBlock && !matchesFloor && !matchesEast && !matchesWest && !matchesNorth && !matchesSouth) {
          return false;
        }
      }
      return true;
    });
  }, [inventory, selectedBlock, selectedType, selectedStatus, search]);

  // Overall statistics
  const stats = useMemo(() => {
    const total = inventory.length;
    const flats = inventory.filter((u) => !u.isShop).length;
    const shops = inventory.filter((u) => u.isShop).length;
    const available = inventory.filter((u) => u.status === 'available').length;
    const booked = inventory.filter((u) => u.status === 'booked' || u.status === 'registered').length;
    const totalVal = inventory.reduce((s, u) => s + (u.saleDeedAmount || 0), 0);
    return { total, flats, shops, available, booked, totalVal };
  }, [inventory]);

  // Block counts
  const blockCounts = useMemo(() => {
    const counts: Record<string, number> = { all: inventory.length };
    for (const u of inventory) {
      const b = u.block.toUpperCase();
      counts[b] = (counts[b] || 0) + 1;
    }
    return counts;
  }, [inventory]);

  const toggleDirections = (unitId: string) => {
    setExpandedDirections((prev) => ({
      ...prev,
      [unitId]: !prev[unitId],
    }));
  };

  const updateUnitStatus = async (status: FlatShopInventory['status']) => {
    if (!statusTargetUnit) return;
    setStatusBusy(true);
    try {
      await api.updateInventoryUnit(statusTargetUnit.id, { status });
      setInventory((prev) =>
        prev.map((item) => (item.id === statusTargetUnit.id ? { ...item, status } : item)),
      );
      if (selectedUnit && selectedUnit.id === statusTargetUnit.id) {
        setSelectedUnit({ ...selectedUnit, status });
      }
      setStatusTargetUnit(null);
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not update status');
    } finally {
      setStatusBusy(false);
    }
  };

  const handleCreateUnit = async () => {
    if (!addForm.unitNo.trim()) {
      showAlert('Missing Unit Number', 'Please enter a Flat or Shop number.');
      return;
    }
    setAddBusy(true);
    try {
      const created = await api.createInventoryUnit(siteId, {
        siteId,
        block: addForm.block.toUpperCase().trim(),
        floor: addForm.floor.trim(),
        detail: `${addForm.floor.trim()} - ${addForm.unitNo.trim()}`,
        unitNo: addForm.unitNo.trim(),
        plotAreaSqmt: parseFloat(addForm.plotAreaSqmt) || 0,
        builtUpAreaSqmt: parseFloat(addForm.builtUpAreaSqmt) || 0,
        reraCarpetAreaSqmt: parseFloat(addForm.reraCarpetAreaSqmt) || 0,
        washBalconyAreaSqmt: parseFloat(addForm.washBalconyAreaSqmt) || 0,
        openTerraceSqmt: parseFloat(addForm.openTerraceSqmt) || 0,
        saleDeedAmount: parseFloat(addForm.saleDeedAmount) || 0,
        east: addForm.east.trim(),
        west: addForm.west.trim(),
        north: addForm.north.trim(),
        south: addForm.south.trim(),
        isShop: addForm.isShop,
        status: 'available',
      });
      setInventory((prev) => [created.unit, ...prev]);
      setShowAddModal(false);
      setAddForm({
        block: 'A',
        floor: '1st Floor',
        unitNo: '',
        plotAreaSqmt: '',
        builtUpAreaSqmt: '',
        reraCarpetAreaSqmt: '',
        washBalconyAreaSqmt: '',
        openTerraceSqmt: '',
        saleDeedAmount: '',
        east: '',
        west: '',
        north: '',
        south: '',
        isShop: false,
      });
      showAlert('Success', `Unit ${created.unit.unitNo} added to inventory.`);
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not add unit');
    } finally {
      setAddBusy(false);
    }
  };

  const handleStartEdit = (unit: FlatShopInventory) => {
    setEditTargetUnit(unit);
    setEditForm({
      block: unit.block || 'A',
      floor: unit.floor || '1st Floor',
      unitNo: unit.unitNo || '',
      plotAreaSqmt: unit.plotAreaSqmt ? String(unit.plotAreaSqmt) : '',
      builtUpAreaSqmt: unit.builtUpAreaSqmt ? String(unit.builtUpAreaSqmt) : '',
      reraCarpetAreaSqmt: unit.reraCarpetAreaSqmt ? String(unit.reraCarpetAreaSqmt) : '',
      washBalconyAreaSqmt: unit.washBalconyAreaSqmt ? String(unit.washBalconyAreaSqmt) : '',
      openTerraceSqmt: unit.openTerraceSqmt ? String(unit.openTerraceSqmt) : '',
      saleDeedAmount: unit.saleDeedAmount ? String(unit.saleDeedAmount) : '',
      east: unit.east || '',
      west: unit.west || '',
      north: unit.north || '',
      south: unit.south || '',
      isShop: !!unit.isShop,
      status: unit.status || 'available',
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!editTargetUnit) return;
    if (!editForm.unitNo.trim()) {
      showAlert('Missing Unit Number', 'Please enter a Flat or Shop number.');
      return;
    }
    const amount = Number(editForm.saleDeedAmount.replace(/,/g, '').trim());
    if (!Number.isFinite(amount) || amount < 0) {
      showAlert('Invalid amount', 'Enter a valid sale deed amount.');
      return;
    }
    setEditBusy(true);
    try {
      const updated = await api.updateInventoryUnit(editTargetUnit.id, {
        unitNo: editForm.unitNo.trim(),
        block: editForm.block.toUpperCase().trim(),
        floor: editForm.floor.trim(),
        detail: `${editForm.floor.trim()} - ${editForm.unitNo.trim()}`,
        plotAreaSqmt: parseFloat(editForm.plotAreaSqmt) || 0,
        builtUpAreaSqmt: parseFloat(editForm.builtUpAreaSqmt) || 0,
        reraCarpetAreaSqmt: parseFloat(editForm.reraCarpetAreaSqmt) || 0,
        washBalconyAreaSqmt: parseFloat(editForm.washBalconyAreaSqmt) || 0,
        openTerraceSqmt: parseFloat(editForm.openTerraceSqmt) || 0,
        saleDeedAmount: amount,
        east: editForm.east.trim(),
        west: editForm.west.trim(),
        north: editForm.north.trim(),
        south: editForm.south.trim(),
        isShop: editForm.isShop,
        status: editForm.status,
      });
      setInventory((prev) =>
        prev.map((item) => (item.id === editTargetUnit.id ? updated.unit : item)),
      );
      if (selectedUnit && selectedUnit.id === editTargetUnit.id) {
        setSelectedUnit(updated.unit);
      }
      setShowEditModal(false);
      setEditTargetUnit(null);
      await onInventoryUpdated();
      showAlert('Unit Updated', `Unit ${editForm.unitNo} updated successfully.`);
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not update unit');
    } finally {
      setEditBusy(false);
    }
  };

  const handleDeleteUnit = (unit: FlatShopInventory) => {
    const doDelete = async () => {
      try {
        await api.deleteInventoryUnit(unit.id);
        setInventory((prev) => prev.filter((item) => item.id !== unit.id));
        if (selectedUnit && selectedUnit.id === unit.id) {
          setSelectedUnit(null);
        }
        showAlert('Deleted', `Unit ${unit.unitNo} was removed from ${siteName} inventory.`);
      } catch (e) {
        showAlert('Error', e instanceof Error ? e.message : 'Could not delete unit');
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Are you sure you want to delete unit "${unit.unitNo}"? This action cannot be undone.`)) {
        void doDelete();
      }
    } else {
      showAlert(
        'Delete Unit',
        `Are you sure you want to delete unit "${unit.unitNo}" from ${siteName} inventory? This action cannot be undone.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: () => void doDelete() },
        ],
      );
    }
  };

  const handlePickAndImportXlsx = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'],
        copyToCacheDirectory: Platform.OS !== 'android',
      });
      if (picked.canceled || !picked.assets || picked.assets.length === 0) return;
      const asset = picked.assets[0];

      setImporting(true);
      setImportProgress('Reading file...');

      const buf = Platform.OS === 'web'
        ? await (asset.file ?? await (await fetch(asset.uri)).blob()).arrayBuffer()
        : await new ExpoFile(asset.uri).arrayBuffer();

      setImportProgress('Parsing worksheets...');
      const { rows, errors } = await parseFlatShopXlsx(buf);
      if (rows.length === 0) {
        showAlert('No rows found', errors[0] || 'Could not find valid unit rows in spreadsheet.');
        setImporting(false);
        return;
      }

      setImportProgress(`Importing ${rows.length} units to ${siteName}...`);
      const importPayload: FlatShopImportRow[] = rows.map((r) => ({
        projectName: r.projectName || siteName,
        block: r.block,
        floor: r.floor,
        detail: r.detail,
        flatNo: r.flatNo,
        plotAreaSqmt: r.plotAreaSqmt,
        builtUpAreaSqmt: r.builtUpAreaSqmt,
        reraCarpetAreaSqmt: r.reraCarpetAreaSqmt,
        washBalconyAreaSqmt: r.washBalconyAreaSqmt,
        openTerraceSqmt: r.openTerraceSqmt,
        saleDeedAmount: r.saleDeedAmount,
        east: r.east,
        west: r.west,
        north: r.north,
        south: r.south,
        isShop: r.isShop,
      }));

      const res = await api.importInventory(siteId, importPayload);
      await Promise.all([loadData(), onInventoryUpdated()]);
      setShowImportModal(false);
      showAlert('Import Complete', `Successfully imported ${res.count} flats and shops into ${siteName}.`);
    } catch (e) {
      showAlert('Import Failed', e instanceof Error ? e.message : 'Could not process spreadsheet.');
    } finally {
      setImporting(false);
    }
  };

  const getStatusTone = (status: string) => {
    switch (status) {
      case 'available':
        return 'success';
      case 'booked':
        return 'accent';
      case 'registered':
        return 'warning';
      case 'blocked':
        return 'danger';
      default:
        return 'neutral';
    }
  };

  return (
    <View style={styles.container}>
      {/* Overview Stat Ribbon */}
      <View style={styles.statRibbon}>
        <View style={styles.statItem}>
          <Text style={styles.statNum}>{stats.total}</Text>
          <Text style={styles.statLabel}>Total Units</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statNum, { color: c.success }]}>{stats.available}</Text>
          <Text style={styles.statLabel}>Available</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statNum, { color: c.accent }]}>{stats.booked}</Text>
          <Text style={styles.statLabel}>Booked</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statNum, { color: c.text }]}>
            ₹{(stats.totalVal / 10000000).toFixed(1)} Cr
          </Text>
          <Text style={styles.statLabel}>Total Value</Text>
        </View>
      </View>

      {/* Search Input */}
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={c.muted} style={{ marginLeft: 12 }} />
        <RNTextInput
          style={styles.searchInput}
          placeholder="Search Flat / Shop No., Block, or Boundary..."
          placeholderTextColor={c.muted}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')} style={styles.clearBtn}>
            <Ionicons name="close-circle" size={18} color={c.muted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Block Filter Pills */}
      <View style={styles.blockFilterWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.blockPills}>
          {BLOCKS.map((b) => {
            const isSelected = selectedBlock === b;
            const count = blockCounts[b] || 0;
            return (
              <TouchableOpacity
                key={b}
                onPress={() => setSelectedBlock(b)}
                activeOpacity={0.75}
                style={[styles.blockPill, isSelected && styles.blockPillActive]}
              >
                <Text style={[styles.blockPillText, isSelected && styles.blockPillTextActive]}>
                  {b === 'all' ? 'All Blocks' : `Block ${b}`}
                </Text>
                <View style={[styles.pillBadge, isSelected && styles.pillBadgeActive]}>
                  <Text style={[styles.pillBadgeText, isSelected && styles.pillBadgeTextActive]}>
                    {count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Sub Filters: Type & Status + Action Buttons */}
      <View style={styles.subFilterRow}>
        <View style={styles.typeGroup}>
          {TYPES.map((t) => {
            const active = selectedType === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                onPress={() => setSelectedType(t.key as any)}
                style={[styles.typeBtn, active && styles.typeBtnActive]}
                activeOpacity={0.7}
              >
                {t.icon && (
                  <Ionicons
                    name={t.icon}
                    size={14}
                    color={active ? '#fff' : c.subtext}
                    style={{ marginRight: 4 }}
                  />
                )}
                <Text style={[styles.typeBtnText, active && styles.typeBtnTextActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {canManage && (
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <TouchableOpacity
              style={[styles.actionIconBtn, { backgroundColor: '#10B981' }]}
              onPress={handlePickAndImportXlsx}
              activeOpacity={0.7}
              accessibilityLabel="Import Excel"
            >
              <Ionicons name="document-text-outline" size={17} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionIconBtn, { backgroundColor: c.accent }]}
              onPress={() => setShowAddModal(true)}
              activeOpacity={0.7}
              accessibilityLabel="Add Flat or Shop"
            >
              <Ionicons name="add" size={19} color="#fff" />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Status Filter Horizontal Strip */}
      <View style={{ marginBottom: 10 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statusPills}>
          {STATUSES.map((s) => {
            const active = selectedStatus === s.key;
            return (
              <TouchableOpacity
                key={s.key}
                onPress={() => setSelectedStatus(s.key)}
                style={[styles.statusPill, active && styles.statusPillActive]}
              >
                <Text style={[styles.statusPillText, active && styles.statusPillTextActive]}>
                  {s.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Results Header */}
      <View style={[styles.listHeaderRow, { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }]}>
        <Text style={styles.resultsCountText}>
          Showing {filteredList.length} of {inventory.length} units
        </Text>
      </View>

      {/* Unit List */}
      {layout === 'floors' && filteredList.length > 0 ? (
        <InventoryFloorPlan units={filteredList} onSelect={setSelectedUnit} refreshing={refreshing} onRefresh={onRefresh} />
      ) : <FlatList
        data={filteredList}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={10}
        maxToRenderPerBatch={15}
        windowSize={5}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} />}
        ListEmptyComponent={
          loading ? (
            <Card style={{ padding: 30, alignItems: 'center' }}>
              <Text style={{ color: c.subtext }}>Loading units...</Text>
            </Card>
          ) : (
            <Card style={{ padding: 30 }}>
              <Empty
                title="No units found"
                subtitle="Try changing your search keywords or filter criteria"
                icon="cube-outline"
              />
            </Card>
          )
        }
        renderItem={({ item }) => {
          const isExpanded = !!expandedDirections[item.id];
          const hasBoundaries = Boolean(item.east || item.west || item.north || item.south);
          const isTerraceAvailable = (item.openTerraceSqmt || 0) > 0;

          return (
            <Card style={styles.unitCard}>
              {/* Card Header */}
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <View style={styles.unitBadgeRow}>
                    <Text style={styles.unitNoText}>{item.unitNo}</Text>
                    <View style={styles.blockFloorBadge}>
                      <Text style={styles.blockFloorText}>
                        Block {item.block} • {item.floor}
                      </Text>
                    </View>
                    <View style={[styles.typeBadge, item.isShop ? styles.shopBadge : styles.flatBadge]}>
                      <Ionicons
                        name={item.isShop ? 'storefront-outline' : 'business-outline'}
                        size={12}
                        color={item.isShop ? (isDark ? '#FBBF24' : '#92400E') : (isDark ? '#38BDF8' : '#0369A1')}
                        style={{ marginRight: 3 }}
                      />
                      <Text style={[styles.typeBadgeText, item.isShop ? styles.shopBadgeText : styles.flatBadgeText]}>
                        {item.isShop ? 'SHOP' : 'FLAT'}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Status Badge with Quick Edit */}
                <TouchableOpacity
                  onPress={() => setStatusTargetUnit(item)}
                  activeOpacity={0.7}
                  style={styles.statusBadgeTouchable}
                >
                  <Badge label={item.status} tone={getStatusTone(item.status)} />
                  <Ionicons name="chevron-down" size={13} color={c.subtext} style={{ marginLeft: 3 }} />
                </TouchableOpacity>
              </View>

              {/* Price & Value Section */}
              <View style={styles.priceRow}>
                <View>
                  <Text style={styles.priceLabel}>Sale Deed Amount</Text>
                  <Text style={styles.priceValue}>{fmtMoney(item.saleDeedAmount)}</Text>
                </View>
                {item.reraCarpetAreaSqmt > 0 && (
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.priceLabel}>RERA Carpet Area</Text>
                    <Text style={styles.areaHighlight}>
                      {item.reraCarpetAreaSqmt} m²{' '}
                      <Text style={styles.areaSub}>({(item.reraCarpetAreaSqmt * 10.7639).toFixed(0)} sq.ft)</Text>
                    </Text>
                  </View>
                )}
              </View>

              {/* Area Breakdown Grid */}
              <View style={styles.areaGrid}>
                <View style={styles.areaCol}>
                  <Text style={styles.areaColLabel}>Built-up</Text>
                  <Text style={styles.areaColVal}>{item.builtUpAreaSqmt ? `${item.builtUpAreaSqmt} m²` : '—'}</Text>
                </View>
                <View style={styles.areaCol}>
                  <Text style={styles.areaColLabel}>Prop. Plot</Text>
                  <Text style={styles.areaColVal}>{item.plotAreaSqmt ? `${item.plotAreaSqmt} m²` : '—'}</Text>
                </View>
                <View style={styles.areaCol}>
                  <Text style={styles.areaColLabel}>Wash & Balc.</Text>
                  <Text style={styles.areaColVal}>{item.washBalconyAreaSqmt ? `${item.washBalconyAreaSqmt} m²` : '—'}</Text>
                </View>
                <View style={[styles.areaCol, isTerraceAvailable && styles.terraceCol]}>
                  <Text style={[styles.areaColLabel, isTerraceAvailable && { color: c.accent }]}>Terrace</Text>
                  <Text style={[styles.areaColVal, isTerraceAvailable && { color: c.accent, fontWeight: '700' }]}>
                    {item.openTerraceSqmt ? `${item.openTerraceSqmt} m²` : '0 m²'}
                  </Text>
                </View>
              </View>

              {/* Boundary / Directions Accordion */}
              {hasBoundaries && (
                <View style={styles.boundarySection}>
                  <TouchableOpacity
                    onPress={() => toggleDirections(item.id)}
                    style={styles.boundaryToggle}
                    activeOpacity={0.7}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="compass-outline" size={15} color={c.accent} />
                      <Text style={styles.boundaryToggleText}>Boundaries / ચારેય દિશા</Text>
                    </View>
                    <Ionicons
                      name={isExpanded ? 'chevron-up-outline' : 'chevron-down-outline'}
                      size={15}
                      color={c.subtext}
                    />
                  </TouchableOpacity>

                  {isExpanded && (
                    <View style={styles.boundaryDetailsBox}>
                      {item.east ? (
                        <View style={styles.directionRow}>
                          <Text style={styles.directionLabel}>East (પૂર્વ):</Text>
                          <Text style={styles.directionText}>{item.east}</Text>
                        </View>
                      ) : null}
                      {item.west ? (
                        <View style={styles.directionRow}>
                          <Text style={styles.directionLabel}>West (પશ્ચિમ):</Text>
                          <Text style={styles.directionText}>{item.west}</Text>
                        </View>
                      ) : null}
                      {item.north ? (
                        <View style={styles.directionRow}>
                          <Text style={styles.directionLabel}>North (ઉત્તર):</Text>
                          <Text style={styles.directionText}>{item.north}</Text>
                        </View>
                      ) : null}
                      {item.south ? (
                        <View style={styles.directionRow}>
                          <Text style={styles.directionLabel}>South (દક્ષિણ):</Text>
                          <Text style={styles.directionText}>{item.south}</Text>
                        </View>
                      ) : null}
                    </View>
                  )}
                </View>
              )}

              {/* Action Buttons Row */}
              <View style={styles.cardActionsRow}>
                <TouchableOpacity
                  onPress={() => setSelectedUnit(item)}
                  style={styles.detailsBtn}
                  activeOpacity={0.7}
                >
                  <Ionicons name="information-circle-outline" size={15} color={c.subtext} style={{ marginRight: 3 }} />
                  <Text style={styles.detailsBtnText}>Specs</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => openUnitDocModal(item)}
                  style={styles.detailsBtn}
                  activeOpacity={0.7}
                  accessibilityLabel={`Generate legal documents for unit ${item.unitNo}`}
                >
                  <Ionicons name="document-text-outline" size={15} color={c.accent} style={{ marginRight: 3 }} />
                  <Text style={[styles.detailsBtnText, { color: c.accent, fontWeight: '700' }]}>Docs</Text>
                </TouchableOpacity>

                {canManage && (
                  <TouchableOpacity
                    onPress={() => handleStartEdit(item)}
                    style={styles.editBtn}
                    activeOpacity={0.7}
                    accessibilityLabel={`Edit unit ${item.unitNo}`}
                  >
                    <Ionicons name="create-outline" size={15} color={c.accent} style={{ marginRight: 3 }} />
                    <Text style={styles.editBtnText}>Edit</Text>
                  </TouchableOpacity>
                )}

                {canDelete && (
                  <TouchableOpacity
                    onPress={() => handleDeleteUnit(item)}
                    style={styles.deleteBtn}
                    activeOpacity={0.7}
                    accessibilityLabel={`Delete unit ${item.unitNo}`}
                  >
                    <Ionicons name="trash-outline" size={15} color={c.danger} />
                  </TouchableOpacity>
                )}

                {item.status === 'available' && onBookUnit && (
                  <TouchableOpacity
                    onPress={() => onBookUnit(item)}
                    style={styles.bookBtn}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={['#0284C7', '#0369A1']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <Ionicons name="cart-outline" size={15} color="#fff" style={{ marginRight: 4 }} />
                    <Text style={styles.bookBtnText}>Book</Text>
                  </TouchableOpacity>
                )}
              </View>
            </Card>
          );
        }}
      />}

      {/* Modal: Full Unit Specification / Deed View */}
      <Modal visible={!!selectedUnit} transparent animationType="slide" onRequestClose={() => setSelectedUnit(null)}>
        <View style={[styles.modalOverlay, desktop && desktopOverlay]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSelectedUnit(null)} />
          <View style={[styles.modalContainer, desktop && desktopDialog]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{selectedUnit?.isShop ? 'Shop' : 'Flat'} {selectedUnit?.unitNo}</Text>
                <Text style={styles.modalSub}>
                  {siteName} • Block {selectedUnit?.block} • {selectedUnit?.floor}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedUnit(null)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={20} color={c.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
              {/* Financial Box */}
              <View style={styles.specBox}>
                <Text style={styles.specBoxTitle}>Sale Deed Financials</Text>
                <View style={styles.specItemRow}>
                  <Text style={styles.specKey}>Total Sale Deed Amount</Text>
                  <Text style={[styles.specVal, { color: c.success, fontWeight: '800', fontSize: 18 }]}>
                    {fmtMoney(selectedUnit?.saleDeedAmount || 0)}
                  </Text>
                </View>
                <View style={styles.specItemRow}>
                  <Text style={styles.specKey}>Status</Text>
                  <Badge label={selectedUnit?.status || 'available'} tone={getStatusTone(selectedUnit?.status || '')} />
                </View>
              </View>

              {/* Areas Dimension Breakdown */}
              <View style={styles.specBox}>
                <Text style={styles.specBoxTitle}>Area Measurements (RERA)</Text>
                <View style={styles.specItemRow}>
                  <Text style={styles.specKey}>RERA Carpet Area</Text>
                  <Text style={styles.specVal}>
                    {selectedUnit?.reraCarpetAreaSqmt} m² ({(Number(selectedUnit?.reraCarpetAreaSqmt || 0) * 10.7639).toFixed(1)} sq.ft)
                  </Text>
                </View>
                <View style={styles.specItemRow}>
                  <Text style={styles.specKey}>Unit Built-up Area</Text>
                  <Text style={styles.specVal}>
                    {selectedUnit?.builtUpAreaSqmt} m² ({(Number(selectedUnit?.builtUpAreaSqmt || 0) * 10.7639).toFixed(1)} sq.ft)
                  </Text>
                </View>
                <View style={styles.specItemRow}>
                  <Text style={styles.specKey}>Prop. Plot Area</Text>
                  <Text style={styles.specVal}>{selectedUnit?.plotAreaSqmt} m²</Text>
                </View>
                <View style={styles.specItemRow}>
                  <Text style={styles.specKey}>Wash & Balcony Area</Text>
                  <Text style={styles.specVal}>
                    {selectedUnit?.washBalconyAreaSqmt ? `${selectedUnit?.washBalconyAreaSqmt} m²` : '—'}
                  </Text>
                </View>
                <View style={styles.specItemRow}>
                  <Text style={styles.specKey}>Open Private Terrace</Text>
                  <Text style={[styles.specVal, Number(selectedUnit?.openTerraceSqmt) > 0 && { color: c.accent, fontWeight: '700' }]}>
                    {selectedUnit?.openTerraceSqmt ? `${selectedUnit?.openTerraceSqmt} m²` : '0 m²'}
                  </Text>
                </View>
              </View>

              {/* Complete Boundary Directions (Bilingual) */}
              <View style={styles.specBox}>
                <Text style={styles.specBoxTitle}>Legal Boundaries (ચતુર્દિશા)</Text>
                <View style={styles.directionBoxItem}>
                  <Text style={styles.directionBoxHead}>🧭 East (પૂર્વ):</Text>
                  <Text style={styles.directionBoxBody}>{selectedUnit?.east || 'ખુલ્લી જગ્યા (Open Space)'}</Text>
                </View>
                <View style={styles.directionBoxItem}>
                  <Text style={styles.directionBoxHead}>🧭 West (પશ્ચિમ):</Text>
                  <Text style={styles.directionBoxBody}>{selectedUnit?.west || 'ખુલ્લી જગ્યા (Open Space)'}</Text>
                </View>
                <View style={styles.directionBoxItem}>
                  <Text style={styles.directionBoxHead}>🧭 North (ઉત્તર):</Text>
                  <Text style={styles.directionBoxBody}>{selectedUnit?.north || 'ખુલ્લી જગ્યા (Open Space)'}</Text>
                </View>
                <View style={styles.directionBoxItem}>
                  <Text style={styles.directionBoxHead}>🧭 South (દક્ષિણ):</Text>
                  <Text style={styles.directionBoxBody}>{selectedUnit?.south || 'ખુલ્લી જગ્યા (Open Space)'}</Text>
                </View>
              </View>

              {/* Modal Action Buttons */}
              <View style={{ gap: 10, marginTop: 6, marginBottom: 20 }}>
                {selectedUnit?.status === 'available' && onBookUnit && (
                  <Button
                    title={`Book Unit ${selectedUnit.unitNo}`}
                    icon="cart-outline"
                    onPress={() => {
                      const u = selectedUnit;
                      setSelectedUnit(null);
                      onBookUnit(u);
                    }}
                  />
                )}
                {(canManage || canDelete) && (
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    {canManage && (
                      <View style={{ flex: 1 }}>
                        <Button
                          title="Edit Details"
                          variant="outline"
                          icon="create-outline"
                          onPress={() => {
                            const u = selectedUnit;
                            setSelectedUnit(null);
                            if (u) handleStartEdit(u);
                          }}
                        />
                      </View>
                    )}
                    {canDelete && (
                      <View style={{ flex: 1 }}>
                        <Button
                          title="Delete"
                          variant="danger"
                          icon="trash-outline"
                          onPress={() => {
                            const u = selectedUnit;
                            if (u) handleDeleteUnit(u);
                          }}
                        />
                      </View>
                    )}
                  </View>
                )}
                <Button
                  title="કાનૂની દસ્તાવેજ (બાનાખત / વેચાણ દસ્તાવેજ)"
                  variant="primary"
                  icon="document-text-outline"
                  onPress={() => {
                    const u = selectedUnit;
                    if (u) {
                      setSelectedUnit(null);
                      openUnitDocModal(u);
                    }
                  }}
                />
                <Button
                  title="Change Unit Status"
                  variant="outline"
                  icon="refresh-outline"
                  onPress={() => {
                    const u = selectedUnit;
                    setSelectedUnit(null);
                    setStatusTargetUnit(u);
                  }}
                />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal: Change Status */}
      <Modal visible={!!statusTargetUnit} transparent animationType="fade">
        <View style={[styles.modalOverlay, desktop && desktopOverlay]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setStatusTargetUnit(null)} />
          <View style={[styles.modalContainer, desktop && desktopDialog, { maxHeight: 380 }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Update Status</Text>
                <Text style={styles.modalSub}>Unit {statusTargetUnit?.unitNo}</Text>
              </View>
              <TouchableOpacity onPress={() => setStatusTargetUnit(null)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={20} color={c.text} />
              </TouchableOpacity>
            </View>

            <View style={{ padding: 20, gap: 10 }}>
              {(['available', 'booked', 'registered', 'blocked'] as const).map((st) => (
                <TouchableOpacity
                  key={st}
                  onPress={() => void updateUnitStatus(st)}
                  style={[styles.statusSelectRow, statusTargetUnit?.status === st && styles.statusSelectRowActive]}
                >
                  <Badge label={st} tone={getStatusTone(st)} />
                  {statusTargetUnit?.status === st && (
                    <Ionicons name="checkmark" size={18} color={c.accent} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal: Import Excel */}
      <Modal visible={showImportModal} transparent animationType="slide">
        <View style={[styles.modalOverlay, desktop && desktopOverlay]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => !importing && setShowImportModal(false)} />
          <View style={[styles.modalContainer, desktop && desktopDialog, { maxHeight: 420 }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Import Inventory Spreadsheet</Text>
                <Text style={styles.modalSub}>{siteName}</Text>
              </View>
              <TouchableOpacity
                onPress={() => !importing && setShowImportModal(false)}
                style={styles.modalCloseBtn}
                disabled={importing}
              >
                <Ionicons name="close" size={20} color={c.text} />
              </TouchableOpacity>
            </View>

            <View style={{ padding: 20, gap: 16 }}>
              <Text style={{ fontSize: 14, color: c.subtext, lineHeight: 20 }}>
                Upload an Excel file (.xlsx) with columns: Block, Floor, Flat No, Prop. Plot Area, Built-up Area,
                RERA Carpet, Wash/Balcony, Open Terrace, Sale Deed Amount, East, West, North, South.
              </Text>

              {importing ? (
                <View style={{ padding: 20, alignItems: 'center', gap: 10 }}>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: c.accent }}>{importProgress}</Text>
                </View>
              ) : (
                <Button
                  title="Choose Excel (.xlsx) File"
                  icon="document-attach-outline"
                  onPress={handlePickAndImportXlsx}
                />
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal: Add Unit Manually */}
      <Modal visible={showAddModal} transparent animationType="slide">
        <View style={[styles.modalOverlay, desktop && desktopOverlay]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => !addBusy && setShowAddModal(false)} />
          <View style={[styles.modalContainer, desktop && desktopDialog, { maxHeight: '88%' }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Add New Unit</Text>
                <Text style={styles.modalSub}>{siteName}</Text>
              </View>
              <TouchableOpacity
                onPress={() => !addBusy && setShowAddModal(false)}
                style={styles.modalCloseBtn}
                disabled={addBusy}
              >
                <Ionicons name="close" size={20} color={c.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }}>
              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Unit Number *">
                    <TextInput
                      value={addForm.unitNo}
                      onChangeText={(v) => setAddForm((f) => ({ ...f, unitNo: v }))}
                      placeholder="e.g. A-1401 or Shop 38"
                    />
                  </Field>
                </View>
                <View style={{ width: 90 }}>
                  <Field label="Block">
                    <TextInput
                      value={addForm.block}
                      onChangeText={(v) => setAddForm((f) => ({ ...f, block: v }))}
                      placeholder="A"
                    />
                  </Field>
                </View>
              </View>

              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Floor">
                    <TextInput
                      value={addForm.floor}
                      onChangeText={(v) => setAddForm((f) => ({ ...f, floor: v }))}
                      placeholder="e.g. 1st Floor / Ground Floor"
                    />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Type">
                    <TouchableOpacity
                      onPress={() => setAddForm((f) => ({ ...f, isShop: !f.isShop }))}
                      style={[styles.typeSelectToggle, addForm.isShop && styles.typeSelectToggleShop]}
                    >
                      <Text style={[styles.typeSelectToggleText, addForm.isShop && { color: '#92400E' }]}>
                        {addForm.isShop ? '🏪 Shop' : '🏢 Flat'}
                      </Text>
                    </TouchableOpacity>
                  </Field>
                </View>
              </View>

              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Sale Deed Amount (₹)">
                    <TextInput
                      value={addForm.saleDeedAmount}
                      onChangeText={(v) => setAddForm((f) => ({ ...f, saleDeedAmount: v }))}
                      placeholder="3800000"
                      keyboardType="numeric"
                    />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="RERA Carpet (sq.mt)">
                    <TextInput
                      value={addForm.reraCarpetAreaSqmt}
                      onChangeText={(v) => setAddForm((f) => ({ ...f, reraCarpetAreaSqmt: v }))}
                      placeholder="60.35"
                      keyboardType="numeric"
                    />
                  </Field>
                </View>
              </View>

              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Built-Up Area (sq.mt)">
                    <TextInput
                      value={addForm.builtUpAreaSqmt}
                      onChangeText={(v) => setAddForm((f) => ({ ...f, builtUpAreaSqmt: v }))}
                      placeholder="68.80"
                      keyboardType="numeric"
                    />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Prop. Plot Area (sq.mt)">
                    <TextInput
                      value={addForm.plotAreaSqmt}
                      onChangeText={(v) => setAddForm((f) => ({ ...f, plotAreaSqmt: v }))}
                      placeholder="25.85"
                      keyboardType="numeric"
                    />
                  </Field>
                </View>
              </View>

              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Wash & Balcony (sq.mt)">
                    <TextInput
                      value={addForm.washBalconyAreaSqmt}
                      onChangeText={(v) => setAddForm((f) => ({ ...f, washBalconyAreaSqmt: v }))}
                      placeholder="4.59"
                      keyboardType="numeric"
                    />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Open Terrace (sq.mt)">
                    <TextInput
                      value={addForm.openTerraceSqmt}
                      onChangeText={(v) => setAddForm((f) => ({ ...f, openTerraceSqmt: v }))}
                      placeholder="0"
                      keyboardType="numeric"
                    />
                  </Field>
                </View>
              </View>

              <Text style={[styles.fieldSectionHeader, { marginTop: 6 }]}>Boundaries (ચારેય દિશા)</Text>

              <Field label="East (પૂર્વ)">
                <TextInput
                  value={addForm.east}
                  onChangeText={(v) => setAddForm((f) => ({ ...f, east: v }))}
                  placeholder="કોમન પેસેજ / લિફ્ટ લોબી"
                />
              </Field>

              <Field label="West (પશ્ચિમ)">
                <TextInput
                  value={addForm.west}
                  onChangeText={(v) => setAddForm((f) => ({ ...f, west: v }))}
                  placeholder="ખુલ્લી જગ્યા (Open Space)"
                />
              </Field>

              <Field label="North (ઉત્તર)">
                <TextInput
                  value={addForm.north}
                  onChangeText={(v) => setAddForm((f) => ({ ...f, north: v }))}
                  placeholder="ફ્લેટ નં. A-102"
                />
              </Field>

              <Field label="South (દક્ષિણ)">
                <TextInput
                  value={addForm.south}
                  onChangeText={(v) => setAddForm((f) => ({ ...f, south: v }))}
                  placeholder="ખુલ્લી જગ્યા (Open Space)"
                />
              </Field>

              <Button
                title="Save Unit to Inventory"
                onPress={handleCreateUnit}
                loading={addBusy}
                icon="checkmark"
                style={{ marginTop: 10, marginBottom: 20 }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal: Edit Unit Details */}
      <Modal visible={showEditModal} transparent animationType="slide">
        <View style={[styles.modalOverlay, desktop && desktopOverlay]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => !editBusy && setShowEditModal(false)} />
          <View style={[styles.modalContainer, desktop && desktopDialog, { maxHeight: '88%' }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Edit Unit {editTargetUnit?.unitNo}</Text>
                <Text style={styles.modalSub}>{siteName} • Inventory Management</Text>
              </View>
              <TouchableOpacity
                onPress={() => !editBusy && setShowEditModal(false)}
                style={styles.modalCloseBtn}
                disabled={editBusy}
              >
                <Ionicons name="close" size={20} color={c.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }}>
              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Unit Number *">
                    <TextInput
                      value={editForm.unitNo}
                      onChangeText={(v) => setEditForm((f) => ({ ...f, unitNo: v }))}
                      placeholder="e.g. A-101"
                    />
                  </Field>
                </View>
                <View style={{ width: 90 }}>
                  <Field label="Block">
                    <TextInput
                      value={editForm.block}
                      onChangeText={(v) => setEditForm((f) => ({ ...f, block: v }))}
                      placeholder="A"
                    />
                  </Field>
                </View>
              </View>

              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Floor">
                    <TextInput
                      value={editForm.floor}
                      onChangeText={(v) => setEditForm((f) => ({ ...f, floor: v }))}
                      placeholder="e.g. 1st Floor / Ground Floor"
                    />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Type">
                    <TouchableOpacity
                      onPress={() => setEditForm((f) => ({ ...f, isShop: !f.isShop }))}
                      style={[styles.typeSelectToggle, editForm.isShop && styles.typeSelectToggleShop]}
                    >
                      <Text style={[styles.typeSelectToggleText, editForm.isShop && { color: '#92400E' }]}>
                        {editForm.isShop ? '🏪 Shop' : '🏢 Flat'}
                      </Text>
                    </TouchableOpacity>
                  </Field>
                </View>
              </View>

              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Sale Deed Amount (₹)">
                    <TextInput
                      value={editForm.saleDeedAmount}
                      onChangeText={(v) => setEditForm((f) => ({ ...f, saleDeedAmount: v }))}
                      placeholder="3800000"
                      keyboardType="numeric"
                    />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="RERA Carpet (sq.mt)">
                    <TextInput
                      value={editForm.reraCarpetAreaSqmt}
                      onChangeText={(v) => setEditForm((f) => ({ ...f, reraCarpetAreaSqmt: v }))}
                      placeholder="60.35"
                      keyboardType="numeric"
                    />
                  </Field>
                </View>
              </View>

              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Built-Up Area (sq.mt)">
                    <TextInput
                      value={editForm.builtUpAreaSqmt}
                      onChangeText={(v) => setEditForm((f) => ({ ...f, builtUpAreaSqmt: v }))}
                      placeholder="68.80"
                      keyboardType="numeric"
                    />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Prop. Plot Area (sq.mt)">
                    <TextInput
                      value={editForm.plotAreaSqmt}
                      onChangeText={(v) => setEditForm((f) => ({ ...f, plotAreaSqmt: v }))}
                      placeholder="25.85"
                      keyboardType="numeric"
                    />
                  </Field>
                </View>
              </View>

              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Wash & Balcony (sq.mt)">
                    <TextInput
                      value={editForm.washBalconyAreaSqmt}
                      onChangeText={(v) => setEditForm((f) => ({ ...f, washBalconyAreaSqmt: v }))}
                      placeholder="4.59"
                      keyboardType="numeric"
                    />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Open Terrace (sq.mt)">
                    <TextInput
                      value={editForm.openTerraceSqmt}
                      onChangeText={(v) => setEditForm((f) => ({ ...f, openTerraceSqmt: v }))}
                      placeholder="0"
                      keyboardType="numeric"
                    />
                  </Field>
                </View>
              </View>

              <Text style={[styles.fieldSectionHeader, { marginTop: 6 }]}>Boundaries (ચારેય દિશા)</Text>

              <Field label="East (પૂર્વ)">
                <TextInput
                  value={editForm.east}
                  onChangeText={(v) => setEditForm((f) => ({ ...f, east: v }))}
                  placeholder="કોમન પેસેજ / લિફ્ટ લોબી"
                />
              </Field>

              <Field label="West (પશ્ચિમ)">
                <TextInput
                  value={editForm.west}
                  onChangeText={(v) => setEditForm((f) => ({ ...f, west: v }))}
                  placeholder="ખુલ્લી જગ્યા (Open Space)"
                />
              </Field>

              <Field label="North (ઉત્તર)">
                <TextInput
                  value={editForm.north}
                  onChangeText={(v) => setEditForm((f) => ({ ...f, north: v }))}
                  placeholder="ફ્લેટ નં. A-102"
                />
              </Field>

              <Field label="South (દક્ષિણ)">
                <TextInput
                  value={editForm.south}
                  onChangeText={(v) => setEditForm((f) => ({ ...f, south: v }))}
                  placeholder="ખુલ્લી જગ્યા (Open Space)"
                />
              </Field>

              <Button
                title="Save Changes"
                onPress={handleSaveEdit}
                loading={editBusy}
                icon="checkmark"
                style={{ marginTop: 10, marginBottom: 20 }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal: Legal Document Generation for Unit */}
      <Modal visible={!!docUnitTarget} transparent animationType="slide" onRequestClose={() => setDocUnitTarget(null)}>
        <View style={[styles.modalOverlay, desktop && desktopOverlay]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDocUnitTarget(null)} />
          <View style={[styles.modalContainer, desktop && desktopDialog, { maxHeight: '88%' }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>કાનૂની દસ્તાવેજ / Legal Documents</Text>
                <Text style={styles.modalSub}>
                  {docUnitTarget?.isShop ? 'Shop' : 'Flat'} {docUnitTarget?.unitNo} • Block {docUnitTarget?.block} • {docUnitTarget?.floor}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setDocUnitTarget(null)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={20} color={c.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 12 }}>
              <Text style={{ fontSize: 12, color: isDark ? '#94A3B8' : c.subtext, fontStyle: 'italic', marginBottom: 4 }}>
                દસ્તાવેજમાં આ યુનિટની તમામ વિગતો (ક્ષેત્રફળ, ચારેય દિશા, વણવહેંચાયેલ જમીન, કિંમત) આપમેળે ભરાશે. ગ્રાહકની વિગતો નીચે દર્શાવો:
              </Text>

              <Field label="Buyer Name / વેચાણ લેનારનું નામ">
                <TextInput
                  value={docBuyerName}
                  onChangeText={setDocBuyerName}
                  placeholder="e.g. રમેશભાઈ પટેલ / Full Name"
                />
              </Field>

              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Phone / મોબાઈલ" hint={mobileError(docBuyerPhone)}>
                    <TextInput
                      value={docBuyerPhone}
                      onChangeText={setDocBuyerPhone}
                      placeholder="98xxxxxxxx"
                      keyboardType="phone-pad"
                    />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="PAN No. (પાન નંબર)" hint={panError(docPan)}>
                    <TextInput
                      value={docPan}
                      onChangeText={text => setDocPan(text.toUpperCase())}
                      placeholder="e.g. ABCDE1234F"
                      autoCapitalize="characters"
                    />
                  </Field>
                </View>
              </View>

              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Age / ઉંમર (વર્ષ)">
                    <TextInput
                      value={docAge}
                      onChangeText={setDocAge}
                      placeholder="૪૦"
                    />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Occupation / ધંધો">
                    <OccupationInput value={docOccupation} onChange={setDocOccupation} />
                  </Field>
                </View>
              </View>

              <Field label="Residential Address / રહેવાસી">
                <TextInput
                  value={docAddress}
                  onChangeText={setDocAddress}
                  placeholder="અમદાવાદ, ગુજરાત"
                />
              </Field>

              {/* Specs Summary Pill */}
              <View style={[styles.specBox, { marginTop: 4 }]}>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: isDark ? '#38BDF8' : c.text, marginBottom: 4 }}>યુનિટ સ્પેશીફીકેશન સારાંશ:</Text>
                <Text style={{ fontSize: 11.5, color: isDark ? '#94A3B8' : c.subtext, lineHeight: 18 }}>
                  • કારપેટ: {docUnitTarget?.reraCarpetAreaSqmt} m² | બિલ્ટ-અપ: {docUnitTarget?.builtUpAreaSqmt} m² | પ્લોટ એરિયા: {docUnitTarget?.plotAreaSqmt} m²{'\n'}
                  • કિંમત: {fmtMoney(docUnitTarget?.saleDeedAmount || 0)} | બાલ્કની/વોશ: {docUnitTarget?.washBalconyAreaSqmt || 0} m²{'\n'}
                  • પૂર્વ: {docUnitTarget?.east ? (docUnitTarget.east.length > 35 ? docUnitTarget.east.substring(0, 35) + '...' : docUnitTarget.east) : '—'}
                </Text>
              </View>

              <View style={{ gap: 10, marginTop: 10, marginBottom: 20 }}>
                <Button
                  title="૧. બાનાખતનો કરાર (27 Pages PDF)"
                  variant="primary"
                  icon="reader-outline"
                  onPress={() => handleGenerateUnitDoc('agreement')}
                  disabled={!!mobileError(docBuyerPhone) || !!panError(docPan)} loading={docBusy}
                />
                <Button
                  title="૨. વેચાણ દસ્તાવેજ (17 Pages PDF)"
                  variant="success"
                  icon="ribbon-outline"
                  onPress={() => handleGenerateUnitDoc('deed')}
                  disabled={!!mobileError(docBuyerPhone) || !!panError(docPan)} loading={docBusy}
                />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = createThemedStyles((c, isDark) => ({
  container: {
    flex: 1,
  },
  statRibbon: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.75)',
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(255, 255, 255, 0.85)',
    marginHorizontal: 16,
    marginBottom: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNum: {
    fontSize: 16,
    fontWeight: '800',
    color: c.text,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: c.subtext,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.08)',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.85)',
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.20)' : 'rgba(255, 255, 255, 0.95)',
    marginHorizontal: 16,
    marginBottom: 10,
    height: 42,
  },
  searchInput: {
    flex: 1,
    height: 42,
    paddingHorizontal: 10,
    fontSize: 14,
    color: c.text,
  },
  clearBtn: {
    padding: 8,
  },
  blockFilterWrap: {
    marginBottom: 8,
  },
  blockPills: {
    paddingHorizontal: 16,
    gap: 8,
  },
  blockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: theme.radius.pill,
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.65)' : 'rgba(255, 255, 255, 0.65)',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(255, 255, 255, 0.85)',
    gap: 6,
  },
  blockPillActive: {
    backgroundColor: c.accent,
    borderColor: c.accentDark,
  },
  blockPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: c.subtext,
  },
  blockPillTextActive: {
    color: '#fff',
  },
  pillBadge: {
    backgroundColor: isDark ? 'rgba(148, 163, 184, 0.15)' : 'rgba(15, 23, 42, 0.06)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  pillBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  pillBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: c.subtext,
  },
  pillBadgeTextActive: {
    color: '#fff',
  },
  subFilterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  typeGroup: {
    flexDirection: 'row',
    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.70)' : 'rgba(255, 255, 255, 0.65)',
    borderRadius: theme.radius.sm,
    padding: 3,
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(255, 255, 255, 0.8)',
  },
  typeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  typeBtnActive: {
    backgroundColor: c.accent,
  },
  typeBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: c.subtext,
  },
  typeBtnTextActive: {
    color: '#fff',
  },
  actionIconBtn: {
    width: 34,
    height: 34,
    borderRadius: theme.radius.sm,
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.20)' : 'rgba(255, 255, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPills: {
    paddingHorizontal: 16,
    gap: 6,
  },
  statusPill: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.55)' : 'rgba(255, 255, 255, 0.55)',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(255, 255, 255, 0.75)',
  },
  statusPillActive: {
    backgroundColor: isDark ? '#38BDF8' : c.text,
    borderColor: isDark ? '#38BDF8' : c.text,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: c.subtext,
  },
  statusPillTextActive: {
    color: '#fff',
  },
  listHeaderRow: {
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  resultsCountText: {
    fontSize: 12,
    fontWeight: '600',
    color: c.subtext,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
    gap: 12,
  },
  unitCard: {
    padding: 14,
    gap: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  unitBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  unitNoText: {
    fontSize: 18,
    fontWeight: '800',
    color: c.text,
  },
  blockFloorBadge: {
    backgroundColor: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.05)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  blockFloorText: {
    fontSize: 12,
    fontWeight: '600',
    color: c.subtext,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  flatBadge: {
    backgroundColor: isDark ? 'rgba(56, 189, 248, 0.16)' : '#E0F2FE',
  },
  shopBadge: {
    backgroundColor: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FEF3C7',
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  flatBadgeText: {
    color: isDark ? '#38BDF8' : '#0369A1',
  },
  shopBadgeText: {
    color: isDark ? '#FBBF24' : '#92400E',
  },
  statusBadgeTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.05)',
  },
  priceLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: c.subtext,
    marginBottom: 2,
  },
  priceValue: {
    fontSize: 17,
    fontWeight: '800',
    color: c.text,
  },
  areaHighlight: {
    fontSize: 14,
    fontWeight: '700',
    color: c.accent,
  },
  areaSub: {
    fontSize: 11,
    fontWeight: '500',
    color: c.subtext,
  },
  areaGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(255, 255, 255, 0.5)',
    borderRadius: theme.radius.sm,
    padding: 8,
    borderWidth: isDark ? 1 : 0,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.12)' : 'transparent',
  },
  areaCol: {
    alignItems: 'center',
  },
  terraceCol: {
    backgroundColor: isDark ? 'rgba(56, 189, 248, 0.15)' : 'rgba(2, 132, 199, 0.1)',
    borderRadius: 6,
    paddingHorizontal: 6,
  },
  areaColLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: c.subtext,
  },
  areaColVal: {
    fontSize: 12,
    fontWeight: '700',
    color: c.text,
    marginTop: 2,
  },
  boundarySection: {
    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(255, 255, 255, 0.65)',
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.04)',
    overflow: 'hidden',
  },
  boundaryToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  boundaryToggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: isDark ? '#38BDF8' : c.accentDark,
  },
  boundaryDetailsBox: {
    paddingHorizontal: 10,
    paddingBottom: 8,
    gap: 4,
    borderTopWidth: 1,
    borderTopColor: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.04)',
  },
  directionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  directionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: isDark ? '#94A3B8' : c.subtext,
    width: 90,
  },
  directionText: {
    flex: 1,
    fontSize: 11,
    color: isDark ? '#E2E8F0' : c.text,
    lineHeight: 16,
  },
  cardActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  detailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: theme.radius.sm,
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.75)',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.20)' : 'rgba(15, 23, 42, 0.08)',
  },
  detailsBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: isDark ? '#F8FAFC' : c.text,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: theme.radius.sm,
    backgroundColor: isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(2, 132, 199, 0.08)',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(56, 189, 248, 0.28)' : 'rgba(2, 132, 199, 0.22)',
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: isDark ? '#38BDF8' : c.accentDark,
  },
  deleteBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 9,
    borderRadius: theme.radius.sm,
    backgroundColor: isDark ? 'rgba(248, 113, 113, 0.14)' : 'rgba(220, 38, 38, 0.08)',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(248, 113, 113, 0.28)' : 'rgba(220, 38, 38, 0.20)',
  },
  bookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: theme.radius.sm,
    overflow: 'hidden',
  },
  bookBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: isDark ? 'rgba(0, 0, 0, 0.65)' : 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    borderWidth: isDark ? 1 : 0,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.18)' : 'transparent',
    borderTopColor: isDark ? 'rgba(56, 189, 248, 0.30)' : 'transparent',
    maxHeight: '80%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: isDark ? 'rgba(148, 163, 184, 0.15)' : 'rgba(15, 23, 42, 0.06)',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: isDark ? '#F8FAFC' : c.text,
  },
  modalSub: {
    fontSize: 12,
    color: isDark ? '#94A3B8' : c.subtext,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  specBox: {
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.75)' : '#F8FAFC',
    borderRadius: theme.radius.md,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.05)',
  },
  specBoxTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: isDark ? '#38BDF8' : c.subtext,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  specItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  specKey: {
    fontSize: 13,
    color: isDark ? '#94A3B8' : c.subtext,
  },
  specVal: {
    fontSize: 13,
    fontWeight: '600',
    color: isDark ? '#F8FAFC' : c.text,
  },
  directionBoxItem: {
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.04)',
  },
  directionBoxHead: {
    fontSize: 12,
    fontWeight: '700',
    color: isDark ? '#38BDF8' : c.accentDark,
    marginBottom: 2,
  },
  directionBoxBody: {
    fontSize: 12,
    color: isDark ? '#E2E8F0' : c.text,
    lineHeight: 18,
  },
  statusSelectRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: theme.radius.md,
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.70)' : '#F8FAFC',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.05)',
  },
  statusSelectRowActive: {
    backgroundColor: isDark ? 'rgba(56, 189, 248, 0.15)' : '#E0F2FE',
    borderColor: isDark ? '#38BDF8' : c.accent,
  },
  formRow: {
    flexDirection: 'row',
    gap: 10,
  },
  typeSelectToggle: {
    height: 42,
    borderRadius: theme.radius.sm,
    backgroundColor: isDark ? 'rgba(56, 189, 248, 0.15)' : '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(56, 189, 248, 0.35)' : 'rgba(2, 132, 199, 0.2)',
  },
  typeSelectToggleShop: {
    backgroundColor: isDark ? 'rgba(245, 158, 11, 0.15)' : '#FEF3C7',
    borderColor: isDark ? 'rgba(245, 158, 11, 0.35)' : 'rgba(217, 119, 6, 0.2)',
  },
  typeSelectToggleText: {
    fontSize: 13,
    fontWeight: '700',
    color: isDark ? '#38BDF8' : '#0369A1',
  },
  fieldSectionHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: isDark ? '#38BDF8' : c.text,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
}));
