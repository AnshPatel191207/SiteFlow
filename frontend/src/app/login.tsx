import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput as RNTextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/store';
import { useAppTheme } from '../context/themeContext';

const ROLES = [
  { key: 'owner', label: 'Owner', email: 'owner@siteflow.app' },
  { key: 'supervisor', label: 'Supervisor', email: 'supervisor@siteflow.app' },
  { key: 'office', label: 'Staff', email: 'office@siteflow.app' },
  { key: 'accountant', label: 'Accountant', email: 'accountant@siteflow.app' },
] as const;

export default function LoginScreen(): React.ReactElement {
  const { login } = useAuth();
  const [selectedRole, setSelectedRole] = useState<string>('owner');
  const [email, setEmail] = useState('owner@siteflow.app');
  const [password, setPassword] = useState('demo1234');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isDark } = useAppTheme();

  const bg = isDark ? '#09090B' : '#F4F4F5';
  const cardBg = isDark ? '#111113' : '#FFFFFF';
  const cardBorder = isDark ? '#27272A' : '#E4E4E7';
  const inputBg = isDark ? '#09090B' : '#F8FAFC';
  const inputBorder = isDark ? '#27272A' : '#D4D4D8';
  const textPrimary = isDark ? '#FAFAFA' : '#09090B';
  const textMuted = isDark ? '#A1A1AA' : '#71717A';
  const activeBg = isDark ? '#FAFAFA' : '#09090B';
  const activeText = isDark ? '#09090B' : '#FAFAFA';

  const doLogin = async () => {
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: 'center',
              alignItems: 'center',
              padding: 20,
            }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View
              style={{
                width: '100%',
                maxWidth: 420,
                backgroundColor: cardBg,
                borderRadius: 18,
                borderWidth: 1,
                borderColor: cardBorder,
                padding: 26,
              }}
            >
              {/* Header */}
              <View style={{ alignItems: 'center', marginBottom: 24 }}>
                <Text
                  style={{
                    fontSize: 28,
                    fontWeight: '700',
                    color: textPrimary,
                    letterSpacing: -0.4,
                  }}
                >
                  Welcome Back
                </Text>
                <Text style={{ fontSize: 13.5, color: textMuted, marginTop: 4 }}>
                  Sign in to your account
                </Text>
              </View>

              {/* Role Selection on Top */}
              <View style={{ marginBottom: 18 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '600',
                    color: textPrimary,
                    marginBottom: 8,
                  }}
                >
                  Role
                </Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {ROLES.map((r) => {
                    const isSelected = selectedRole === r.key;
                    return (
                      <TouchableOpacity
                        key={r.key}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        activeOpacity={0.85}
                        onPress={() => {
                          setSelectedRole(r.key);
                          setEmail(r.email);
                          setPassword('demo1234');
                          setError(null);
                        }}
                        style={{
                          flex: 1,
                          paddingVertical: 10,
                          paddingHorizontal: 6,
                          borderRadius: 10,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: isSelected ? activeBg : inputBg,
                          borderWidth: 1,
                          borderColor: isSelected ? activeBg : inputBorder,
                        }}
                      >
                        <Text
                          numberOfLines={1}
                          style={{
                            fontSize: 12.5,
                            fontWeight: isSelected ? '700' : '500',
                            color: isSelected ? activeText : textMuted,
                          }}
                        >
                          {r.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Email Field */}
              <View style={{ marginBottom: 16 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '600',
                    color: textPrimary,
                    marginBottom: 8,
                  }}
                >
                  Email
                </Text>
                <RNTextInput
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val);
                    const matched = ROLES.find((r) => r.email.toLowerCase() === val.trim().toLowerCase());
                    if (matched) setSelectedRole(matched.key);
                  }}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoCorrect={false}
                  placeholder="Enter your email"
                  placeholderTextColor={textMuted}
                  returnKeyType="next"
                  style={{
                    backgroundColor: inputBg,
                    borderWidth: 1,
                    borderColor: inputBorder,
                    borderRadius: 10,
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    fontSize: 14,
                    color: textPrimary,
                  }}
                />
              </View>

              {/* Password Field */}
              <View style={{ marginBottom: 20 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '600',
                    color: textPrimary,
                    marginBottom: 8,
                  }}
                >
                  Password
                </Text>
                <View style={{ justifyContent: 'center' }}>
                  <RNTextInput
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    placeholder="••••••••"
                    placeholderTextColor={textMuted}
                    returnKeyType="go"
                    onSubmitEditing={doLogin}
                    style={{
                      backgroundColor: inputBg,
                      borderWidth: 1,
                      borderColor: inputBorder,
                      borderRadius: 10,
                      paddingHorizontal: 14,
                      paddingRight: 44,
                      paddingVertical: 12,
                      fontSize: 14,
                      color: textPrimary,
                    }}
                  />
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                    onPress={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: 0,
                      width: 44,
                      height: 44,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={18}
                      color={textMuted}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Error */}
              {error ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    backgroundColor: 'rgba(220, 38, 38, 0.12)',
                    padding: 12,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: 'rgba(220, 38, 38, 0.25)',
                    marginBottom: 16,
                  }}
                >
                  <Ionicons name="alert-circle" size={16} color="#EF4444" />
                  <Text style={{ color: '#EF4444', fontSize: 13, flex: 1, fontWeight: '600' }}>
                    {error}
                  </Text>
                </View>
              ) : null}

              {/* Sign in Button */}
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Sign in"
                disabled={busy}
                activeOpacity={0.85}
                onPress={doLogin}
                style={{
                  backgroundColor: activeBg,
                  borderRadius: 10,
                  paddingVertical: 13,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: busy ? 0.7 : 1,
                }}
              >
                {busy ? (
                  <ActivityIndicator size="small" color={activeText} />
                ) : (
                  <Text style={{ fontSize: 15, fontWeight: '700', color: activeText }}>
                    Sign in
                  </Text>
                )}
              </TouchableOpacity>

              {/* Footer Helper */}
              <Text
                style={{
                  textAlign: 'center',
                  fontSize: 12,
                  color: textMuted,
                  marginTop: 18,
                  lineHeight: 18,
                }}
              >
                Use your role-based credentials. Contact admin if you need help.
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
