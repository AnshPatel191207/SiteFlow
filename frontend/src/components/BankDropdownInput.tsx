import React, { useState } from 'react';
import { Keyboard, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TextInput } from './ui';
import { useAppTheme } from '../context/themeContext';

export const allIndianBanks = [
  // Public Sector Banks (Nationalised & SBI)
  'State Bank of India',
  'Bank of Baroda',
  'Punjab National Bank',
  'Canara Bank',
  'Union Bank of India',
  'Bank of India',
  'Indian Bank',
  'Central Bank of India',
  'Indian Overseas Bank',
  'UCO Bank',
  'Bank of Maharashtra',
  'Punjab & Sind Bank',

  // Major Private Sector Banks
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'IndusInd Bank',
  'Yes Bank',
  'Federal Bank',
  'IDFC FIRST Bank',
  'IDBI Bank',
  'Bandhan Bank',
  'South Indian Bank',
  'RBL Bank',
  'Karur Vysya Bank',
  'City Union Bank',
  'Tamilnad Mercantile Bank',
  'Karnataka Bank',
  'Jammu & Kashmir Bank',
  'CSB Bank',
  'Dhanlaxmi Bank',
  'Nainital Bank',
  'DCB Bank',

  // Small Finance Banks
  'AU Small Finance Bank',
  'Equitas Small Finance Bank',
  'Ujjivan Small Finance Bank',
  'Jana Small Finance Bank',
  'Capital Small Finance Bank',
  'Suryoday Small Finance Bank',
  'Utkarsh Small Finance Bank',
  'ESAF Small Finance Bank',
  'Fincare Small Finance Bank',
  'North East Small Finance Bank',
  'Shivalik Small Finance Bank',
  'Unity Small Finance Bank',

  // Payments Banks
  'Airtel Payments Bank',
  'India Post Payments Bank',
  'Fino Payments Bank',
  'Paytm Payments Bank',
  'Jio Payments Bank',
  'NSDL Payments Bank',

  // Major Regional & Co-operative Banks (Gujarat & National)
  'Kalupur Commercial Co-op Bank',
  'Ahmedabad Mercantile Co-op Bank',
  'Gujarat State Co-operative Bank',
  'Mehsana Urban Co-op Bank',
  'Rajkot Nagarik Sahakari Bank',
  'Saraswat Co-operative Bank',
  'Cosmos Co-operative Bank',
  'SVC Co-operative Bank',
  'TJSB Sahakari Bank',
  'Bharat Co-operative Bank',
  'Baroda Gujarat Gramin Bank',
  'Saurashtra Gramin Bank',

  // Foreign Banks in India
  'Standard Chartered Bank',
  'Citibank',
  'HSBC Bank',
  'Deutsche Bank',
  'DBS Bank India',
  'Barclays Bank',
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

  const query = (value || '').trim().toLowerCase();
  const filteredBanks = query
    ? allIndianBanks.filter((b) => b.toLowerCase().includes(query))
    : allIndianBanks;

  return (
    <View>
      <View style={{ justifyContent: 'center' }}>
        <TextInput
          accessibilityLabel="Bank Name"
          value={value}
          placeholder={placeholder}
          onFocus={() => setExpanded(true)}
          onChangeText={(text) => {
            onChange(text);
            if (!expanded) setExpanded(true);
          }}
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
            maxHeight: 240,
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
              {filteredBanks.length} Banks Available
            </Text>
            {!!value && (
              <TouchableOpacity onPress={() => onChange('')}>
                <Text style={{ fontSize: 11, color: colors.danger, fontWeight: '600' }}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>
          <ScrollView nestedScrollEnabled style={{ maxHeight: 200 }} keyboardShouldPersistTaps="handled">
            {filteredBanks.length > 0 ? (
              filteredBanks.map((bank) => (
                <TouchableOpacity
                  key={bank}
                  accessibilityRole="button"
                  accessibilityState={{ selected: value === bank }}
                  style={{
                    paddingVertical: 9,
                    paddingHorizontal: 12,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.hairline,
                    backgroundColor: value === bank ? colors.accent + '15' : 'transparent',
                  }}
                  onPress={() => {
                    onChange(bank);
                    setExpanded(false);
                    Keyboard.dismiss();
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
              ))
            ) : (
              <View style={{ padding: 12 }}>
                <Text style={{ color: colors.subtext, fontSize: 12 }}>
                  No pre-listed bank matches "{value}". Using custom bank name.
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
}
