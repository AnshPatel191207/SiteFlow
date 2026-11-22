import React, { useState } from 'react';
import { Keyboard, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TextInput } from '../ui';
import { useAppTheme } from '../themeContext';

const commonBanks = [
  'State Bank of India',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Bank of Baroda',
  'Kotak Mahindra Bank',
  'Punjab National Bank',
  'Canara Bank',
  'Union Bank of India',
  'IndusInd Bank',
];

export function BankDropdownInput({
  value,
  onChange,
  placeholder = 'Select or enter bank name...',
}: {
  value: string;
  onChange: (bank: string) => void;
  placeholder?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const { colors } = useAppTheme();

  return (
    <View>
      <View style={{ justifyContent: 'center' }}>
        <TextInput
          accessibilityLabel="Bank Name"
          value={value}
          placeholder={placeholder}
          onFocus={() => setExpanded(false)}
          onChangeText={onChange}
          style={{ paddingRight: 42 }}
        />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Bank options"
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
          <ScrollView nestedScrollEnabled style={{ maxHeight: 210 }}>
            {commonBanks.map((bank) => (
              <TouchableOpacity
                key={bank}
                accessibilityRole="button"
                accessibilityState={{ selected: value === bank }}
                style={{ padding: 10, borderBottomWidth: 1, borderBottomColor: colors.hairline }}
                onPress={() => {
                  onChange(bank);
                  setExpanded(false);
                }}
              >
                <Text
                  style={{
                    color: value === bank ? colors.accent : colors.text,
                    fontWeight: value === bank ? '700' : '400',
                    fontSize: 13,
                  }}
                >
                  🏦 {bank}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}
