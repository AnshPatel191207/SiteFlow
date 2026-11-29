import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme, createThemedStyles } from '../constants/theme';
import { useAuth } from '../context/store';
import { Button, Card, Field, ScreenGradient, TextInput } from '../components/ui';
import { useAppTheme } from '../context/themeContext';

const c = theme.colors;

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
    <View style={{ flex: 1 }}>
      <ScreenGradient>
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              contentContainerStyle={styles.scroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Construction Brand Identity */}
              <View style={styles.logoWrap}>
                <View style={styles.logo}>
                  <Image
                    source={isDark ? require('../../assets/icon.png') : require('../../assets/icon-light.png')}
                    style={styles.logoImage}
                    resizeMode="cover"
                  />
                </View>
                <View style={styles.badgePill}>
                  <Ionicons name="construct-outline" size={11} color={c.accent} />
                  <Text style={styles.badgePillText}>ENTERPRISE GRADE</Text>
                </View>
                <Text style={styles.brand}>SiteFlow</Text>
                <Text style={styles.tagline}>Multi-Site Construction ERP</Text>
              </View>

              {/* Glassy Sign-in Card */}
              <Card style={styles.card}>
                <View style={{ alignItems: 'center', marginBottom: 18 }}>
                  <Text style={styles.cardTitle}>Welcome Back</Text>
                  <Text style={styles.cardSub}>Sign in to your account</Text>
                </View>

                <View style={{ gap: 14 }}>
                  {/* Role Selection on Top */}
                  <View>
                    <Text style={styles.roleLabel}>Role</Text>
                    <View style={styles.roleRow}>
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
                            style={[
                              styles.roleTab,
                              isSelected && styles.roleTabActive,
                            ]}
                          >
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.roleTabText,
                                isSelected && styles.roleTabTextActive,
                              ]}
                            >
                              {r.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  <Field label="Email">
                    <TextInput
                      value={email}
                      onChangeText={(val) => {
                        setEmail(val);
                        const matched = ROLES.find((r) => r.email.toLowerCase() === val.trim().toLowerCase());
                        if (matched) setSelectedRole(matched.key);
                      }}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      autoCorrect={false}
                      placeholder="you@company.com"
                      returnKeyType="next"
                    />
                  </Field>

                  <Field label="Password">
                    <View style={{ justifyContent: 'center' }}>
                      <TextInput
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry={!showPassword}
                        placeholder="••••••••"
                        returnKeyType="go"
                        onSubmitEditing={doLogin}
                        style={{ paddingRight: 44 }}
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
                          color={c.subtext}
                        />
                      </TouchableOpacity>
                    </View>
                  </Field>

                  {error ? (
                    <View style={styles.errorBox}>
                      <Ionicons name="alert-circle" size={16} color={c.danger} />
                      <Text style={styles.errorText}>{error}</Text>
                    </View>
                  ) : null}

                  <Button title="Sign in" onPress={doLogin} loading={busy} icon="log-in-outline" />

                  <Text style={styles.footerHelp}>
                    Use your role-based credentials. Contact admin if you need help.
                  </Text>
                </View>
              </Card>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </ScreenGradient>
    </View>
  );
}

const styles = createThemedStyles((c, isDark) => ({
  scroll: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    padding: 24,
    paddingTop: 28,
    gap: 8,
    flexGrow: 1,
    justifyContent: 'center',
  },
  logoWrap: { alignItems: 'center', marginBottom: 16 },
  logo: {
    overflow: 'hidden',
    width: 80,
    height: 80,
    borderRadius: 22,
    borderWidth: 1.5,
    backgroundColor: isDark ? '#0C172B' : '#FFFFFF',
    borderColor: isDark ? 'rgba(56, 189, 248, 0.35)' : 'rgba(2, 132, 199, 0.20)',
    ...theme.shadow.card,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
    backgroundColor: isDark ? 'rgba(56, 189, 248, 0.15)' : 'rgba(2, 132, 199, 0.10)',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(2, 132, 199, 0.20)',
  },
  badgePillText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: c.accent,
    letterSpacing: 0.5,
  },
  brand: { fontSize: 32, fontWeight: '800', color: c.text, marginTop: 8, letterSpacing: -0.6 },
  tagline: { fontSize: 13.5, color: c.subtext, marginTop: 2, fontWeight: '500' },
  card: { padding: 22, borderRadius: 22 },
  cardTitle: { fontSize: 22, fontWeight: '800', color: c.text, letterSpacing: -0.3 },
  cardSub: { fontSize: 13, color: c.subtext, marginTop: 3 },
  roleLabel: { fontSize: 13, fontWeight: '600', color: c.text, marginBottom: 8 },
  roleRow: { flexDirection: 'row', gap: 8 },
  roleTab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(241, 245, 249, 0.9)',
    borderWidth: 1,
    borderColor: c.cardBorder,
  },
  roleTabActive: {
    backgroundColor: c.accent,
    borderColor: c.accent,
  },
  roleTabText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: c.subtext,
  },
  roleTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(220, 38, 38, 0.12)',
    padding: 12,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.25)',
  },
  errorText: { color: c.danger, fontSize: 13, flex: 1, fontWeight: '600' },
  footerHelp: {
    textAlign: 'center',
    fontSize: 12,
    color: c.subtext,
    marginTop: 4,
    lineHeight: 18,
  },
}));
