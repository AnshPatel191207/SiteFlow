import { useState } from 'react';
import { Keyboard, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TextInput } from './ui';
import { useAppTheme } from '../context/themeContext';
import { Broker } from '../utils/partners';

export function BrokerDropdownInput({
  brokers,
  brokerId,
  brokerName,
  onSelect,
  placeholder = 'Select broker or Direct (No Broker)...',
}: {
  brokers: Broker[];
  brokerId: string;
  brokerName: string;
  onSelect: (brokerId: string, brokerName: string) => void;
  placeholder?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const { colors } = useAppTheme();

  const query = (brokerName || '').trim().toLowerCase();
  const filteredBrokers = query
    ? brokers.filter((b) => b.name.toLowerCase().includes(query) || (b.phone || '').includes(query))
    : brokers;

  return (
    <View>
      <View style={{ justifyContent: 'center' }}>
        <TextInput
          accessibilityLabel="Referred by Broker"
          value={brokerName}
          placeholder={placeholder}
          onFocus={() => setExpanded(true)}
          onChangeText={(text) => {
            const match = brokers.find((b) => b.name.toLowerCase() === text.trim().toLowerCase());
            onSelect(match ? match.id : '', text);
            if (!expanded) setExpanded(true);
          }}
          style={{ paddingRight: 42 }}
        />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Broker options"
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
              {filteredBrokers.length} Broker{filteredBrokers.length === 1 ? '' : 's'}
            </Text>
            {!!brokerName && (
              <TouchableOpacity
                onPress={() => {
                  onSelect('', '');
                  setExpanded(false);
                }}
              >
                <Text style={{ fontSize: 11, color: colors.danger, fontWeight: '600' }}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>
          <ScrollView nestedScrollEnabled style={{ maxHeight: 180 }} keyboardShouldPersistTaps="handled">
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ selected: !brokerId && !brokerName }}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: colors.hairline,
              }}
              onPress={() => {
                onSelect('', '');
                setExpanded(false);
              }}
            >
              <Text
                style={{
                  color: !brokerId && !brokerName ? colors.accent : colors.text,
                  fontWeight: !brokerId && !brokerName ? '700' : '500',
                  fontSize: 13,
                }}
              >
                Direct (No Broker)
              </Text>
            </TouchableOpacity>
            {filteredBrokers.map((b) => {
              const isSel = brokerId === b.id || brokerName.toLowerCase() === b.name.toLowerCase();
              return (
                <TouchableOpacity
                  key={b.id}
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
                    onSelect(b.id, b.name);
                    setExpanded(false);
                  }}
                >
                  <Text
                    style={{
                      color: isSel ? colors.accent : colors.text,
                      fontWeight: isSel ? '700' : '400',
                      fontSize: 13,
                    }}
                  >
                    🤝 {b.name}
                  </Text>
                  {b.phone ? (
                    <Text style={{ fontSize: 11, color: colors.subtext }}>{b.phone}</Text>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );
}
