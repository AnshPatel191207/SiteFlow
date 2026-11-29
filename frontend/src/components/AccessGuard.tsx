import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/store';
import { NavScreenName } from '../context/drawerContext';
import { canAccessScreen, formatRoleLabel } from '../utils/permissions';
import { router } from 'expo-router';
import { useAppTheme } from '../context/themeContext';
import { Button, Card, ScreenGradient } from './ui';
import { ScreenHeader } from './common';

interface Props {
  screen: NavScreenName;
  screenLabel?: string;
  children: React.ReactNode;
}

export function AccessGuard({ screen, screenLabel, children }: Props): React.ReactElement {
  const { user } = useAuth();
  const { colors: c } = useAppTheme();

  const allowed = canAccessScreen(user?.role, screen);

  if (allowed) {
    return <>{children}</>;
  }

  const roleName = formatRoleLabel(user?.role).toUpperCase();
  const label = screenLabel || screen;

  return (
    <View style={{ flex: 1 }}>
      <ScreenGradient>
        <SafeAreaView style={{ flex: 1 }} edges={['top']}>
          <ScreenHeader
            badge="Restricted Access"
            title={label}
            subtitle="Access Permission Required"
          />
          <View style={styles.centerContainer}>
            <Card style={styles.card}>
              <View style={[styles.iconBox, { backgroundColor: c.accentSoft }]}>
                <Ionicons name="lock-closed" size={32} color={c.accent} />
              </View>
              <Text style={[styles.title, { color: c.text }]}>Section Restricted</Text>
              <Text style={[styles.message, { color: c.subtext }]}>
                Your role ({roleName}) does not have permission to access {label}.
                Please contact the project owner or administrator if you require access.
              </Text>
              <Button
                title="Return to Dashboard"
                icon="home-outline"
                onPress={() => router.replace('/')}
                style={{ marginTop: 8 }}
              />
            </Card>
          </View>
        </SafeAreaView>
      </ScreenGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    padding: 24,
    gap: 12,
  },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});
