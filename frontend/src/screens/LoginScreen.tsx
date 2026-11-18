import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { theme, createThemedStyles } from '../theme';
import { useAuth } from '../store';
import { Button, Card, Field, ScreenGradient, TextInput } from '../ui';
import { useAppTheme } from '../themeContext';

const c = theme.colors;

const ROLES = [
  { label: 'Owner', email: 'owner@siteflow.app', icon: 'shield-checkmark' as const, tone: '#0284C7' },
  { label: 'Supervisor', email: 'supervisor@siteflow.app', icon: 'construct' as const, tone: '#D97706' },
  { label: 'Office', email: 'office@siteflow.app', icon: 'briefcase' as const, tone: '#059669' },
  { label: 'Accountant', email: 'accountant@siteflow.app', icon: 'calculator' as const, tone: '#6366F1' },
];

export default function LoginScreen(): React.ReactElement {
  const { login, loadDemoAndLogin } = useAuth();
  const [email, setEmail] = useState('owner@siteflow.app');
  const [password, setPassword] = useState('demo1234');
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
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

  const doDemo = async () => {
    setError(null);
    setDemoBusy(true);
    try {
      await loadDemoAndLogin();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load demo');
    } finally {
      setDemoBusy(false);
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
                  <LinearGradient
                    colors={['#0284C7', '#0369A1']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <Ionicons name="business" size={34} color="#fff" />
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
                <Text style={styles.cardTitle}>Internal Portal Access</Text>
                <Text style={styles.cardSub}>Sign in with your company credentials</Text>

                <View style={{ gap: 14, marginTop: 18 }}>
                  <Field label="Staff Email">
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      autoCorrect={false}
                      placeholder="you@company.com"
                      returnKeyType="next"
                    />
                  </Field>
                  <Field label="Password">
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry
                      placeholder="••••••••"
                      returnKeyType="go"
                      onSubmitEditing={doLogin}
                    />
                  </Field>

                  {error ? (
                    <View style={styles.errorBox}>
                      <Ionicons name="alert-circle" size={16} color={c.danger} />
                      <Text style={styles.errorText}>{error}</Text>
                    </View>
                  ) : null}

                  <Button title="Sign In to Workspace" onPress={doLogin} loading={busy} icon="log-in-outline" />
                  <Button
                    title="Load Demo Data & Explore"
                    onPress={doDemo}
                    variant="outline"
                    loading={demoBusy}
                    icon="sparkles-outline"
                  />
                </View>
              </Card>

              {/* Quick Role Fill Chips */}
              <Text style={styles.roleHint}>Quick role access (demo password: demo1234)</Text>
              <View style={styles.roleRow}>
                {ROLES.map((r) => (
                  <TouchableOpacity
                    key={r.email}
                    style={styles.roleChip}
                    activeOpacity={0.8}
                    onPress={() => {
                      setEmail(r.email);
                      setPassword('demo1234');
                    }}
                  >
                    <LinearGradient
                      colors={
                        isDark
                          ? ['rgba(30, 41, 59, 0.85)', 'rgba(15, 23, 42, 0.75)']
                          : ['rgba(255, 255, 255, 0.85)', 'rgba(255, 255, 255, 0.55)']
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0.5, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <Ionicons name={r.icon} size={15} color={r.tone} />
                    <Text style={styles.roleText}>{r.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </ScreenGradient>
    </View>
  );
}

const styles = createThemedStyles((c, isDark) => ({
  scroll: {
    width: '100%', maxWidth: 560, alignSelf: 'center', padding: 24, paddingTop: 30, gap: 8, flexGrow: 1, justifyContent: 'center' },
  logoWrap: { alignItems: 'center', marginBottom: 20 },
  logo: {
    overflow: 'hidden',
    width: 76,
    height: 76,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: isDark ? 'rgba(56, 189, 248, 0.30)' : 'rgba(255, 255, 255, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.card,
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
  cardTitle: { fontSize: 19, fontWeight: '800', color: c.text, letterSpacing: -0.2 },
  cardSub: { fontSize: 13, color: c.subtext, marginTop: 3 },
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
  roleHint: { textAlign: 'center', color: c.subtext, fontSize: 12, marginTop: 20, fontWeight: '600' },
  roleRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 10 },
  roleChip: {
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: theme.radius.pill,
    borderWidth: 1.2,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.20)' : 'rgba(255, 255, 255, 0.85)',
    ...theme.shadow.soft,
  },
  roleText: { fontSize: 12.5, fontWeight: '700', color: c.text },
}));
