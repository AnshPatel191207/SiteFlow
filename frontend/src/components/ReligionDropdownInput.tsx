import React, { useState } from 'react';
import { Keyboard, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TextInput } from './ui';
import { useAppTheme } from '../context/themeContext';

const religions = ['હિન્દુ', 'જૈન', 'મુસ્લિમ', 'ખ્રિસ્તી', 'શીખ', 'બૌદ્ધ', 'અન્ય'];

export function ReligionDropdownInput({
  value,
  onChange,
  placeholder = 'હિન્દુ',
}: {
  value: string;
  onChange: (religion: string) => void;
  placeholder?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const { colors } = useAppTheme();

  return (
    <View>
      <View style={{ justifyContent: 'center' }}>
        <TextInput
          accessibilityLabel="Religion"
          value={value}
          placeholder={placeholder}
          onFocus={() => setExpanded(false)}
          onChangeText={onChange}
          style={{ paddingRight: 42 }}
        />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Religion options"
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
            zIndex: 10,
          }}
        >
          {religions.map((option) => (
            <TouchableOpacity
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: value === option }}
              style={{ padding: 10 }}
              onPress={() => {
                onChange(option);
                setExpanded(false);
              }}
            >
              <Text
                style={{
                  color: value === option ? colors.accent : colors.text,
                  fontWeight: value === option ? '700' : '400',
                }}
              >
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}
