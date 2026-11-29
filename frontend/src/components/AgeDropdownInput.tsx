import React, { useState } from 'react';
import { Keyboard, Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TextInput } from './ui';
import { useAppTheme } from '../context/themeContext';

const ages = ['પુખ્ત', ...Array.from({ length: 100 }, (_, i) => String(i + 1))];

export function AgeDropdownInput({
  value,
  onChange,
  placeholder = 'પુખ્ત',
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}) {
  const [showPicker, setShowPicker] = useState(false);
  const { colors } = useAppTheme();

  return (
    <View>
      <View style={{ justifyContent: 'center' }}>
        <TextInput
          accessibilityLabel="Age"
          value={value}
          placeholder={placeholder}
          onChangeText={onChange}
          style={{ paddingRight: 42 }}
        />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Age options"
          onPress={() => {
            Keyboard.dismiss();
            setShowPicker(true);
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
          <Ionicons name="chevron-down" size={17} color={colors.subtext} />
        </TouchableOpacity>
      </View>

      <Modal visible={showPicker} transparent animationType="fade" onRequestClose={() => setShowPicker(false)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowPicker(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.45)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 340,
              maxHeight: 420,
              backgroundColor: colors.cardSolid,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.cardBorder,
              padding: 16,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>Select Age / ઉંમર (1 to 100)</Text>
              <TouchableOpacity onPress={() => setShowPicker(false)}>
                <Ionicons name="close" size={20} color={colors.subtext} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={true} style={{ flexGrow: 0 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {ages.map((a) => {
                  const isSel = value === a;
                  return (
                    <TouchableOpacity
                      key={a}
                      onPress={() => {
                        onChange(a);
                        setShowPicker(false);
                      }}
                      style={{
                        paddingVertical: 7,
                        paddingHorizontal: 10,
                        borderRadius: 6,
                        backgroundColor: isSel ? colors.accent : colors.hairline,
                        minWidth: a === 'પુખ્ત' ? 70 : 40,
                        alignItems: 'center',
                      }}
                    >
                      <Text
                        style={{
                          color: isSel ? '#fff' : colors.text,
                          fontWeight: isSel ? '700' : '500',
                          fontSize: 12,
                        }}
                      >
                        {a}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}
