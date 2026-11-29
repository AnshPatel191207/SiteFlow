import { AccessGuard } from '../components/AccessGuard';
import { previewHtml } from '../services/pdf';
import { useFocusEffect } from 'expo-router';
import { showAlert } from '../utils/alerts';
import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Modal,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme, createThemedStyles } from '../constants/theme';
import { api } from '../services/api';
import { useAuth, useSites } from '../context/store';
import { canManageMaterials, canDeleteMaterial } from '../utils/permissions';
import { Material, StockTx, StockTxType } from '../types';
import { fmtMoney } from '../utils/format';
import { Badge, Button, Card, Empty, Field, ProgressBar, ScreenGradient, Skeleton, TextInput } from '../components/ui';
import { NoActiveSite, ScreenHeader, SiteBar } from '../components/common';

const c = theme.colors;

const materialCatalog: Record<string, string> = {
  // Cement & Concrete
  'Cement (OPC 53 Grade)': 'bag',
  'Cement (OPC 43 Grade)': 'bag',
  'Cement (PPC)': 'bag',
  'White Cement': 'bag',
  'Ready-Mix Concrete (M20)': 'm³',
  'Ready-Mix Concrete (M25)': 'm³',
  'Ready-Mix Concrete (M30)': 'm³',

  // Steel & Reinforcement (by diameter / type)
  'TMT Steel Bars 8mm': 'kg',
  'TMT Steel Bars 10mm': 'kg',
  'TMT Steel Bars 12mm': 'kg',
  'TMT Steel Bars 16mm': 'kg',
  'TMT Steel Bars 20mm': 'kg',
  'TMT Steel Bars 25mm': 'kg',
  'TMT Steel Bars 32mm': 'kg',
  'Binding Wire (18/20 Gauge)': 'kg',
  'Structural Steel (Angles / Channels / Beams)': 'kg',
  'MS Plates / Flats': 'kg',

  // Sand & Aggregates
  'River Sand (Plaster / Fine)': 'cft',
  'Manufactured Sand (M-Sand)': 'cft',
  'Coarse Aggregate (10mm / Grit)': 'cft',
  'Coarse Aggregate (20mm / Kapchi)': 'cft',
  'Coarse Aggregate (40mm / Metal)': 'cft',

  // Bricks & Blocks
  'Red Clay Bricks': 'piece',
  'Fly Ash Bricks': 'piece',
  'AAC Blocks (4 inch / 100mm)': 'piece',
  'AAC Blocks (6 inch / 150mm)': 'piece',
  'AAC Blocks (8 inch / 200mm)': 'piece',
  'Concrete Solid / Hollow Blocks': 'piece',
  'Block Jointing Mortar': 'bag',

  // Shuttering, Timber & Waterproofing
  'Shuttering Plywood (12mm)': 'sheet',
  'Shuttering Plywood (18mm)': 'sheet',
  'Timber / Ballis / Battens': 'cft',
  'Waterproofing Compound (Liquid / Powder)': 'kg',

  // Plumbing & Pipes
  'PVC Drainage Pipe (75mm / 3 inch)': 'm',
  'PVC Drainage Pipe (110mm / 4 inch)': 'm',
  'PVC Drainage Pipe (160mm / 6 inch)': 'm',
  'CPVC Water Pipe (1/2 inch / 15mm)': 'm',
  'CPVC Water Pipe (3/4 inch / 20mm)': 'm',
  'CPVC Water Pipe (1 inch / 25mm)': 'm',
  'UPVC Pipe (1 inch)': 'm',
  'UPVC Pipe (1.5 inch)': 'm',
  'UPVC Pipe (2 inch)': 'm',
  'Pipe Fittings (Elbows / Tees / Couplers)': 'piece',

  // Electrical
  'Electrical Conduit Pipe (20mm)': 'm',
  'Electrical Conduit Pipe (25mm)': 'm',
  'Electrical Wire (1.0 sq.mm)': 'm',
  'Electrical Wire (1.5 sq.mm)': 'm',
  'Electrical Wire (2.5 sq.mm)': 'm',
  'Electrical Wire (4.0 sq.mm)': 'm',
  'Electrical Wire (6.0 sq.mm)': 'm',
  'Modular Switches & Sockets': 'piece',
  'MCB & Distribution Boards': 'piece',

  // Finishing & Hardware
  'Floor Tiles (Vitrified 2x2 / 2x4)': 'm²',
  'Wall Tiles (Ceramic)': 'm²',
  'Granite / Marble Slabs': 'm²',
  'Tile Adhesive (20kg)': 'bag',
  'Gypsum Plaster': 'bag',
  'Wall Putty (Acrylic / White)': 'bag',
  'Interior / Exterior Primer': 'L',
  'Emulsion / Weathercoat Paint': 'L',
  'Flush Doors / Main Doors': 'piece',
  'Aluminium / UPVC Windows': 'piece',
  'Toughened / Clear Glass': 'm²',
  'Sanitary Fixtures & CP Fittings': 'piece',
  'Nails, Screws & Fasteners': 'kg',
  'Diesel / Fuel': 'L',
  'Safety Helmets, Belts & PPE': 'piece',
};

export default function MaterialsScreen(): React.ReactElement {
  return (
    <AccessGuard screen="Materials" screenLabel="Material Stock">
      <MaterialsScreenContent />
    </AccessGuard>
  );
}

function MaterialsScreenContent(): React.ReactElement {
  const { user } = useAuth();
  const canManage = canManageMaterials(user?.role);
  const canDelete = canDeleteMaterial(user?.role);
  const { activeSite, activeSiteId } = useSites();
  const [materials, setMaterials] = useState<Material[]>([]);
  const [history, setHistory] = useState<StockTx[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [movement, setMovement] = useState('All');
  const [from, setFrom] = useState(''), [to, setTo] = useState('');
  const [minimum, setMinimum] = useState(''), [maximum, setMaximum] = useState('');
  const [oldest, setOldest] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const rows = history.map(tx => {
    const material = materials.find(m => m.id === tx.materialId);
    const date = new Date(tx.createdAt);
    const day = [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
    const isOpening = tx.note?.toLowerCase().includes('opening') || tx.note?.toLowerCase().includes('initial');
    const kind = isOpening ? 'Opening stock / addition' : tx.type === 'adjust' ? 'Adjusted to' : tx.type === 'issue' ? 'Issued' : 'Received';
    return {tx, day, kind, name:tx.materialName || material?.name || 'Stock item', unit:tx.unit || material?.unit || ''};
  }).filter(r => (movement === 'All' || movement === r.kind || (movement === 'Received' && (r.kind === 'Received' || r.kind === 'Opening stock / addition'))) && (!from || r.day >= from) && (!to || r.day <= to)
    && (!minimum || r.tx.qty >= Number(minimum)) && (!maximum || r.tx.qty <= Number(maximum))
    && [r.name,r.unit,r.tx.note].some(value => value?.toLowerCase().includes(search.trim().toLowerCase())));
  if (oldest) rows.reverse();
  const validRange = [from,to].every(d => !d || (/^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0,10) === d))
    && (!from || !to || from <= to) && [minimum,maximum].every(q => !q || (Number.isFinite(Number(q)) && Number(q)>=0))
    && (!minimum || !maximum || Number(minimum)<=Number(maximum));
  const exportHistory = async () => {
    const escape = (v:string) => v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const body = rows.map(r => '<tr>'+[new Date(r.tx.createdAt).toLocaleString(),r.name,r.kind,String(r.tx.qty),r.unit,r.tx.note || ''].map(v=>'<td>'+escape(v)+'</td>').join('')+'</tr>').join('');
    try {
      setHistoryOpen(false);
      await previewHtml('<html><meta charset="utf-8"><style>body{font:12px sans-serif}table{width:100%;border-collapse:collapse}td,th{padding:6px;text-align:left;border-bottom:1px solid #ccc}tr{break-inside:avoid}</style><h1>Stock history</h1><p>'+escape(activeSite?.name || '')+' · '+rows.length+' records</p><table><thead><tr><th>Date</th><th>Material</th><th>Movement</th><th>Quantity</th><th>Unit</th><th>Note</th></tr></thead><tbody>'+body+'</tbody></table></html>', 'Stock_history', {width:595,height:842});
    } catch(e) { showAlert('Export failed',String(e)); }
  };
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);

  // add form
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [stock, setStock] = useState('');
  const [rate, setRate] = useState('');
  const [reorder, setReorder] = useState('');

  // move modal
  const [moveTarget, setMoveTarget] = useState<Material | null>(null);
  const [moveType, setMoveType] = useState<StockTxType>('inward');
  const [moveQty, setMoveQty] = useState('');
  const [moveNote, setMoveNote] = useState('');
  const [moveBusy, setMoveBusy] = useState(false);

  const load = useCallback(async () => {
    if (!activeSiteId) {
      setLoading(false);
      return;
    }
    try {
      const { materials: m, history: movements } = await api.getMaterials(activeSiteId);
      setMaterials(m);
      setHistory(movements || []);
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

  const addMaterial = async () => {
    if (!activeSiteId) return;
    if (!name.trim()) {
      showAlert('Missing name', 'Enter a material name.');
      return;
    }
    setBusy(true);
    try {
      await api.createMaterial(activeSiteId, {
        name: name.trim(),
        unit: unit.trim() || 'unit',
        stockQty: Number(stock) || 0,
        rate: Number(rate) || 0,
        reorderLevel: Number(reorder) || 0,
      });
      setName('');
      setUnit('');
      setStock('');
      setRate('');
      setReorder('');
      setCatalogOpen(false);
      setShowForm(false);
      await load();
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not add material');
    } finally {
      setBusy(false);
    }
  };

  const openMove = (m: Material, type: StockTxType) => {
    setMoveTarget(m);
    setMoveType(type);
    setMoveQty('');
    setMoveNote('');
  };

  const confirmMove = async () => {
    if (!moveTarget) return;
    const q = Number(moveQty);
    if (!moveQty.trim() || !Number.isFinite(q) || q < 0 || (moveType !== 'adjust' && q === 0)) {
      showAlert('Invalid quantity', moveType === 'adjust' ? 'Enter zero or a positive quantity.' : 'Enter a positive number.');
      return;
    }
    setMoveBusy(true);
    try {
      await api.moveStock(moveTarget.id, moveType, q, moveNote.trim());
      setMoveTarget(null);
      await load();
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not update stock');
    } finally {
      setMoveBusy(false);
    }
  };

  const deleteMaterial = (m: Material) => {
    showAlert('Delete material', `Remove "${m.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteMaterial(m.id);
            await load();
          } catch (e) {
            showAlert('Error', e instanceof Error ? e.message : 'Could not delete');
          }
        },
      },
    ]);
  };

  const moveLabels: Record<StockTxType, string> = {
    inward: 'Add stock (Inward)',
    issue: 'Issue stock',
    adjust: 'Adjust to quantity',
  };

  return (
    <View style={{ flex: 1 }}>
      <ScreenGradient>
        <SafeAreaView style={{ flex: 1 }} edges={['top']}>
          <ScreenHeader
            title="Materials"
            subtitle={activeSite?.name || 'No site selected'}
            right={
              activeSiteId && canManage ? (
                <TouchableOpacity style={styles.addBtn} onPress={() => setShowForm((s) => !s)} activeOpacity={0.8}>
                  <Ionicons name={showForm ? 'close' : 'add'} size={22} color="#fff" />
                </TouchableOpacity>
              ) : undefined
            }
          />
          <SiteBar />

          {!activeSiteId ? (
            <NoActiveSite />
          ) : (
            <FlatList
              data={materials}
              keyExtractor={(m) => m.id}
              contentContainerStyle={{ padding: 20, paddingTop: 10, gap: 12, paddingBottom: 130 }}
              showsVerticalScrollIndicator={false}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} />}
              keyboardShouldPersistTaps="handled"
              ListHeaderComponent={<View style={{gap: 10}}>
                <Button small title={`Stock history (${history.length})`} icon="time-outline" variant="outline" onPress={() => setHistoryOpen(true)} />
                {showForm ? (
                  <Card style={{ gap: 12, marginBottom: 4 }}>
                    <Text style={styles.formTitle}>Add material</Text>
                    <Field label="Name">
                      <View style={{flexDirection:'row', alignItems:'center', gap:8}}>
                        <TextInput style={{flex:1}} value={name} onChangeText={v => { setName(v); setCatalogOpen(true); }}
                          placeholder="Select or type a material" />
                        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Material options"
                          accessibilityState={{expanded:catalogOpen}} onPress={() => setCatalogOpen(!catalogOpen)} style={{padding:10}}>
                          <Ionicons name={catalogOpen ? 'chevron-up' : 'chevron-down'} size={20} color={c.accent}/>
                        </TouchableOpacity>
                      </View>
                      {catalogOpen && <View style={{gap:4}}>
                        {Object.keys(materialCatalog).filter(option => option.toLowerCase().includes(name.trim().toLowerCase())).map(option =>
                          <TouchableOpacity key={option} style={{padding:8}} onPress={() => {
                            setName(option); setUnit(materialCatalog[option]); setCatalogOpen(false);
                          }}><Text style={styles.matMeta}>{option}</Text></TouchableOpacity>)}
                      </View>}
                    </Field>
                    <View style={styles.formRow}>
                      <View style={{ flex: 1 }}>
                        <Field label="Unit">
                          <TextInput value={unit} onChangeText={setUnit} placeholder="bag / kg / cft" />
                        </Field>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Field label="Opening stock">
                          <TextInput value={stock} onChangeText={setStock} placeholder="0" keyboardType="numeric" />
                        </Field>
                      </View>
                    </View>
                    <View style={styles.formRow}>
                      <View style={{ flex: 1 }}>
                        <Field label="Rate (₹)">
                          <TextInput value={rate} onChangeText={setRate} placeholder="0" keyboardType="numeric" />
                        </Field>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Field label="Reorder level">
                          <TextInput value={reorder} onChangeText={setReorder} placeholder="0" keyboardType="numeric" />
                        </Field>
                      </View>
                    </View>
                    <Button title="Add material" onPress={addMaterial} loading={busy} icon="checkmark" />
                  </Card>
                ) : null}</View>}
              renderItem={({ item }) => {
                const low = item.stockQty <= item.reorderLevel;
                const barValue = item.reorderLevel > 0
                  ? Math.min(100, (item.stockQty / (item.reorderLevel * 2)) * 100)
                  : 100;
                return (
                  <Card>
                    <View style={styles.matTop}>
                      <View style={{ flex: 1 }}>
                        <View style={styles.nameRow}>
                          <Text style={styles.matName}>{item.name}</Text>
                          {low ? <Badge label="LOW" tone="danger" icon="alert-circle" /> : null}
                        </View>
                        <Text style={styles.matMeta}>{fmtMoney(item.rate)} / {item.unit}</Text>
                      </View>
                      {canDelete && (
                        <TouchableOpacity onPress={() => deleteMaterial(item)} style={styles.trash}>
                          <Ionicons name="trash-outline" size={17} color={c.danger} />
                        </TouchableOpacity>
                      )}
                    </View>

                    <View style={styles.stockRow}>
                      <Text style={styles.stockQty}>
                        {item.stockQty} <Text style={styles.stockUnit}>{item.unit}</Text>
                      </Text>
                      <Text style={styles.stockVal}>Value {fmtMoney(item.stockQty * item.rate)}</Text>
                    </View>
                    <View style={{ marginTop: 8 }}>
                      <ProgressBar value={barValue} tone={low ? 'warning' : 'success'} height={6} />
                    </View>
                    <Text style={styles.reorderText}>Reorder at {item.reorderLevel} {item.unit}</Text>

                    {canManage && (
                      <View style={styles.actions}>
                        <Button title="In" small variant="success" icon="add" onPress={() => openMove(item, 'inward')} style={{ flex: 1 }} />
                        <Button title="Out" small variant="danger" icon="remove" onPress={() => openMove(item, 'issue')} style={{ flex: 1 }} />
                        <Button title="Adjust" small variant="outline" icon="options-outline" onPress={() => openMove(item, 'adjust')} style={{ flex: 1 }} />
                      </View>
                    )}
                  </Card>
                );
              }}
              ListEmptyComponent={
                loading ? (
                  <View style={{ gap: 10 }}>
                    {[0, 1, 2].map((i) => <Skeleton key={i} height={140} />)}
                  </View>
                ) : (
                  <View style={{ paddingTop: 20 }}>
                    <Empty icon="cube-outline" title="No materials" subtitle="Tap + to add materials for this site." />
                  </View>
                )
              }
            />
          )}
        </SafeAreaView>
      </ScreenGradient>

      <Modal visible={historyOpen} transparent animationType="slide" onRequestClose={() => setHistoryOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard,{height:'78%'}]}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Stock history</Text>
              <TouchableOpacity accessibilityLabel="Close stock history" onPress={() => setHistoryOpen(false)}>
                <Ionicons name="close" size={24} color={c.subtext}/>
              </TouchableOpacity>
            </View>
            <View style={styles.formRow}>
              <Button small variant="outline" title={filtersOpen?'Hide filters':'Filters'} onPress={()=>setFiltersOpen(!filtersOpen)} />
              <Button small title="Export PDF" disabled={!validRange || !rows.length} onPress={()=>void exportHistory()} />
            </View>
            <FlatList keyboardShouldPersistTaps="handled" ListHeaderComponent={filtersOpen ? <View style={{gap:6}}>
              <TextInput placeholder="Search material, unit or note" value={search} onChangeText={setSearch}/>
              <View style={{flexDirection:'row',flexWrap:'wrap',gap:4}}>{['All','Opening stock / addition','Received','Issued','Adjusted to'].map(k=><Button small key={k} title={k} variant={movement===k?'primary':'outline'} onPress={()=>setMovement(k)}/>)}</View>
              <View style={styles.formRow}><TextInput style={{flex:1}} placeholder="From YYYY-MM-DD" value={from} onChangeText={setFrom}/><TextInput style={{flex:1}} placeholder="To YYYY-MM-DD" value={to} onChangeText={setTo}/></View>
              <View style={styles.formRow}><TextInput style={{flex:1}} placeholder="Min quantity" keyboardType="numeric" value={minimum} onChangeText={setMinimum}/><TextInput style={{flex:1}} placeholder="Max quantity" keyboardType="numeric" value={maximum} onChangeText={setMaximum}/></View>
              <View style={styles.formRow}><Button small variant="outline" title={oldest?'Oldest first':'Newest first'} onPress={()=>setOldest(!oldest)}/><Button small variant="outline" title="Reset filters" onPress={()=>{setFrom('');setTo('');setMinimum('');setMaximum('');setMovement('All');setSearch('');setOldest(false)}}/></View>
            </View>:undefined} data={validRange?rows:[]} keyExtractor={r => r.tx.id} contentContainerStyle={{gap:10,paddingVertical:10}}
              ListEmptyComponent={<Text style={styles.matMeta}>{validRange?'No matching stock movements.':'Check the dates and quantity range.'}</Text>}
              renderItem={({item:row}) => {
                const {tx:item,kind:movement}=row;
                return <Card>
                  <Text style={styles.matName}>{row.name}</Text>
                  <Text style={styles.matMeta}>{movement} · {item.qty} {row.unit}</Text>
                  <Text style={styles.matMeta}>{new Date(item.createdAt).toLocaleString()}</Text>
                  {!!item.note && item.note !== 'Opening stock' && <Text style={styles.matMeta}>{item.note}</Text>}
                </Card>;
              }}/>
          </View>
        </View>
      </Modal>
      <Modal visible={moveTarget !== null} transparent animationType="slide" onRequestClose={() => setMoveTarget(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>{moveTarget?.name}</Text>
              <TouchableOpacity onPress={() => setMoveTarget(null)}>
                <Ionicons name="close" size={24} color={c.subtext} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSub}>
              Current: {moveTarget?.stockQty} {moveTarget?.unit}
            </Text>
            <View style={styles.typeRow}>
              {(['inward', 'issue', 'adjust'] as StockTxType[]).map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.typeChip, moveType === t && styles.typeChipActive]}
                  onPress={() => setMoveType(t)}
                >
                  <Text style={[styles.typeText, moveType === t && styles.typeTextActive]}>
                    {t === 'inward' ? 'In' : t === 'issue' ? 'Out' : 'Adjust'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.moveHint}>{moveTarget ? moveLabels[moveType] : ''}</Text>
            <View style={{ gap: 12, marginTop: 4 }}>
              <Field label={moveType === 'adjust' ? 'Set stock to' : 'Quantity'}>
                <TextInput value={moveQty} onChangeText={setMoveQty} placeholder="0" keyboardType="numeric" autoFocus />
              </Field>
              <Field label="Note">
                <TextInput value={moveNote} onChangeText={setMoveNote} placeholder="Optional" />
              </Field>
              <Button title="Confirm" onPress={confirmMove} loading={moveBusy} icon="checkmark" />
            </View>
          </View>
        </View>
      </Modal>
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
  formTitle: { fontSize: 16, fontWeight: '800', color: c.text },
  formRow: { flexDirection: 'row', gap: 12 },
  matTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  matName: { fontSize: 16, fontWeight: '800', color: c.text },
  matMeta: { fontSize: 12, color: c.subtext, marginTop: 3 },
  trash: {
    width: 36,
    height: 36,
    borderRadius: theme.radius.sm,
    backgroundColor: c.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stockRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 12 },
  stockQty: { fontSize: 24, fontWeight: '800', color: c.text },
  stockUnit: { fontSize: 14, fontWeight: '600', color: c.subtext },
  stockVal: { fontSize: 13, color: c.subtext, fontWeight: '600' },
  reorderText: { fontSize: 11, color: c.muted, marginTop: 6, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 14 },
  modalOverlay: {
    flex: 1,
    backgroundColor: isDark ? 'rgba(0, 0, 0, 0.65)' : 'rgba(15, 42, 89, 0.25)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: c.cardSolid,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    paddingBottom: 40,
    gap: 8,
  },
  modalHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modalTitle: { fontSize: 18, fontWeight: '800', color: c.text, flex: 1 },
  modalSub: { fontSize: 13, color: c.subtext, fontWeight: '600' },
  typeRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  typeChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
    backgroundColor: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 42, 89, 0.05)',
    alignItems: 'center',
  },
  typeChipActive: { backgroundColor: c.accent },
  typeText: { fontSize: 13, fontWeight: '700', color: c.subtext },
  typeTextActive: { color: '#fff' },
  moveHint: { fontSize: 12, color: c.muted, marginTop: 8, marginBottom: 4, fontWeight: '600' },
}));
