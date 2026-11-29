import React, { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../context/themeContext';
import type { FlatShopInventory } from '../types';

type Unit = FlatShopInventory;
type Floor = { name: string; units: Unit[] };
const natural = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const statuses = ['available', 'booked', 'registered', 'blocked'] as const;

function elevation(name: string) {
  const basement = /^(?:b|basement)\s*-?\s*(\d+)?(?:\s+floor)?$/i.exec(name);
  if (basement) return -Number(basement[1] || 1);
  if (/^(?:g|gf|ground(?: floor)?)$/i.test(name)) return 0;
  const level = /^(?:floor\s*)?(-?\d+)(?:st|nd|rd|th)?(?:\s+floor)?$/i.exec(name);
  return level ? Number(level[1]) : -Infinity;
}

function groupUnits(units: Unit[]) {
  type Block = { name: string; floors: Map<string, Floor>; counts: Record<Unit['status'], number>; total: number };
  const blocks = new Map<string, Block>();
  for (const unit of units) {
    const name = unit.block.trim().toUpperCase();
    let block = blocks.get(name);
    if (!block) {
      block = { name, floors: new Map(), counts: { available: 0, booked: 0, registered: 0, blocked: 0 }, total: 0 };
      blocks.set(name, block);
    }
    const floorName = unit.floor.trim() || 'Unspecified';
    const key = floorName.toLowerCase();
    let floor = block.floors.get(key);
    if (!floor) {
      floor = { name: floorName, units: [] };
      block.floors.set(key, floor);
    }
    floor.units.push(unit);
    block.counts[unit.status]++;
    block.total++;
  }
  return [...blocks.values()].sort((a, b) => natural.compare(a.name, b.name)).map(block => {
    const floors = [...block.floors.values()].sort((a, b) =>
      elevation(b.name) - elevation(a.name) || natural.compare(a.name, b.name));
    for (const floor of floors) floor.units.sort((a, b) => natural.compare(a.unitNo, b.unitNo));
    return { ...block, floors };
  });
}

export function InventoryFloorPlan({ units, onSelect, refreshing, onRefresh }: {
  units: Unit[]; onSelect: (unit: Unit) => void; refreshing: boolean; onRefresh: () => void;
}) {
  const { colors: c } = useAppTheme();
  const blocks = useMemo(() => groupUnits(units), [units]);
  const palette = {
    available: { backgroundColor: c.cardSolid, borderColor: c.muted },
    booked: { backgroundColor: c.accentSoft, borderColor: c.accent },
    registered: { backgroundColor: c.warningSoft, borderColor: c.warning },
    blocked: { backgroundColor: c.dangerSoft, borderColor: c.danger },
  };
  return (
    <FlatList data={blocks} keyExtractor={block => block.name} refreshing={refreshing} onRefresh={onRefresh}
      contentContainerStyle={s.list} renderItem={({ item: block }) => (
        <View style={[s.panel, { backgroundColor: c.cardSolid, borderColor: c.cardBorder }]}>
          <View style={s.header}>
            <View>
              <Text style={[s.title, { color: c.text }]}>{block.name ? `Block ${block.name}` : 'Unassigned block'}</Text>
              <Text style={[s.summary, { color: c.subtext }]}>{block.floors.length} {block.floors.length === 1 ? 'floor' : 'floors'} · {block.total} {block.total === 1 ? 'unit' : 'units'}</Text>
            </View>
            <View style={s.legend}>
              {statuses.map(status => (
                <View key={status} style={s.legendItem}>
                  <View style={[s.swatch, palette[status]]} />
                  <Text style={[s.legendText, { color: c.subtext }]}>{status} {block.counts[status]}</Text>
                </View>
              ))}
            </View>
          </View>
          {block.floors.map(floor => (
            <View key={floor.name} style={[s.row, { borderColor: c.hairline }]}>
              <Text style={[s.floor, { color: c.subtext }]}>{floor.name}</Text>
              <View style={s.tiles}>
                {floor.units.map(unit => (
                  <Pressable key={unit.id} accessibilityRole="button"
                    accessibilityLabel={`${unit.isShop ? 'Shop' : 'Flat'} ${unit.unitNo}, ${floor.name}, ${unit.status}`}
                    onPress={() => onSelect(unit)}
                    style={({ pressed }) => [s.tile, palette[unit.status], pressed && { opacity: 0.65 }]}>
                    <Text style={[s.number, { color: c.text }]}>{unit.unitNo}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}
    />
  );
}

const s = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingBottom: 40, gap: 12 },
  panel: { padding: 14, borderRadius: 14, borderWidth: 1 },
  header: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '700' },
  summary: { fontSize: 12, marginTop: 3 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  legendItem: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  swatch: { width: 11, height: 11, borderWidth: 1, borderRadius: 3 },
  legendText: { fontSize: 11, textTransform: 'capitalize' },
  row: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: 5 },
  floor: { width: 54, paddingTop: 10, fontSize: 12, fontWeight: '600' },
  tiles: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  tile: { minWidth: 60, maxWidth: '100%', minHeight: 40, justifyContent: 'center', paddingHorizontal: 7, borderRadius: 6, borderWidth: 1 },
  number: { textAlign: 'center', fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
