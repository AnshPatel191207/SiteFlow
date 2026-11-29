import React, { useState } from 'react';
import { Keyboard, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TextInput } from './ui';
import { useAppTheme } from '../context/themeContext';

const occupations = ['નોકરી', 'ધંધો', 'ઘરકામ', 'નિવૃત'];

export function OccupationInput({ value, onChange }: { value: string; onChange: (occupation: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const { colors } = useAppTheme();
  return <View>
    <View style={{ justifyContent: 'center' }}>
      <TextInput accessibilityLabel="Occupation" value={value} placeholder="ધંધો"
        onFocus={() => setExpanded(false)} onChangeText={onChange} style={{ paddingRight: 42 }} />
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Occupation options"
        accessibilityState={{ expanded }} onPress={() => { Keyboard.dismiss(); setExpanded(!expanded); }}
        style={{ position: 'absolute', right: 0, width: 40, height: 42, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={17} color={colors.subtext} />
      </TouchableOpacity>
    </View>
    {expanded && <View style={{ marginTop: 4, borderRadius: 8, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.cardSolid }}>
      {occupations.map(option => <TouchableOpacity key={option} accessibilityRole="button" accessibilityState={{ selected: value === option }}
        style={{ padding: 10 }} onPress={() => { onChange(option); setExpanded(false); }}>
        <Text style={{ color: value === option ? colors.accent : colors.text }}>{option}</Text>
      </TouchableOpacity>)}
    </View>}
  </View>;
}
