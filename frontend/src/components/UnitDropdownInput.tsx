import { useState } from 'react';
import { Keyboard, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TextInput } from './ui';
import { useAppTheme } from '../context/themeContext';
import { FlatShopInventory } from '../types';
import { fmtMoney } from '../utils/format';

export function UnitDropdownInput({
  units,
  value,
  onSelectUnit,
  onChangeText,
  placeholder = 'Select or enter Unit Ref (e.g. A-302)',
}: {
  units: FlatShopInventory[];
  value: string;
  onSelectUnit: (unit: FlatShopInventory) => void;
  onChangeText: (text: string) => void;
  placeholder?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const { colors } = useAppTheme();

  const availableUnits = units.filter((u) => u.status === 'available');
  const query = (value || '').trim().toLowerCase();
  const filteredUnits = query
    ? availableUnits.filter(
        (u) =>
          u.unitNo.toLowerCase().includes(query) ||
          (u.detail || '').toLowerCase().includes(query) ||
          (u.block || '').toLowerCase().includes(query),
      )
    : availableUnits;

  return (
    <View>
      <View style={{ justifyContent: 'center' }}>
        <TextInput
          accessibilityLabel="Unit Ref"
          value={value}
          placeholder={placeholder}
          onFocus={() => setExpanded(true)}
          onChangeText={(text) => {
            onChangeText(text);
            if (!expanded) setExpanded(true);
          }}
          style={{ paddingRight: 42 }}
        />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Unit options"
          accessibilityState={{ expanded }}
          onPress={() => {
            Keyboard.dismiss();
            setExpanded(!expanded);
          }}
          style={{
            position: 'absolute',
            right: 0,
            width: 40,
            height: 42,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={17} color={colors.subtext} />
        </TouchableOpacity>
      </View>
      {expanded && (
        <View
          style={{
            marginTop: 4,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: colors.cardBorder,
            backgroundColor: colors.cardSolid,
            maxHeight: 220,
            zIndex: 30,
          }}
        >
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderBottomWidth: 1,
              borderBottomColor: colors.hairline,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '700', color: colors.subtext }}>
              {filteredUnits.length} Available Unit{filteredUnits.length === 1 ? '' : 's'}
            </Text>
            {!!value && (
              <TouchableOpacity
                onPress={() => {
                  onChangeText('');
                  setExpanded(false);
                }}
              >
                <Text style={{ fontSize: 11, color: colors.danger, fontWeight: '600' }}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>
          <ScrollView nestedScrollEnabled style={{ maxHeight: 180 }} keyboardShouldPersistTaps="handled">
            {filteredUnits.length > 0 ? (
              filteredUnits.map((u) => {
                const isSel = value.trim().toLowerCase() === u.unitNo.toLowerCase();
                return (
                  <TouchableOpacity
                    key={u.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSel }}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      borderBottomWidth: 1,
                      borderBottomColor: colors.hairline,
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                    onPress={() => {
                      onSelectUnit(u);
                      setExpanded(false);
                    }}
                  >
                    <View>
                      <Text
                        style={{
                          color: isSel ? colors.accent : colors.text,
                          fontWeight: isSel ? '700' : '600',
                          fontSize: 13,
                        }}
                      >
                        {u.unitNo}
                        {u.block ? ` · ${u.block}` : ''}
                        {u.detail ? ` · ${u.detail}` : ''}
                      </Text>
                      {u.reraCarpetAreaSqmt > 0 ? (
                        <Text style={{ fontSize: 11, color: colors.subtext }}>{u.reraCarpetAreaSqmt} sq.mt RERA</Text>
                      ) : null}
                    </View>
                    {u.saleDeedAmount > 0 ? (
                      <Text style={{ fontSize: 12, fontWeight: '700', color: colors.accent }}>
                        {fmtMoney(u.saleDeedAmount)}
                      </Text>
                    ) : null}
                  </TouchableOpacity>
                );
              })
            ) : (
              <View style={{ padding: 12 }}>
                <Text style={{ fontSize: 12, color: colors.subtext }}>
                  No matching available units. You can type a custom Unit Ref above.
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
}
