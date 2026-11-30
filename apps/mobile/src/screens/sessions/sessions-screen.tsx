import type { PublicSessionDto } from '@shared/dto/session.js';
import type * as React from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { useRevokeSession, useSessions } from '../../features/sessions/api/revoke-session.js';
import { Card, SecondaryButton, Screen } from '../../shared/ui/primitives.js';

export interface SessionsScreenProps {
  readonly onBack: () => void;
}

export function SessionsScreen({ onBack }: SessionsScreenProps): React.JSX.Element {
  const sessions = useSessions();
  const revoke = useRevokeSession();

  return (
    <Screen>
      <Card title="Active sessions">
        {sessions.isPending ? (
          <ActivityIndicator />
        ) : sessions.isError || sessions.data === undefined ? (
          <Text>Unable to load sessions.</Text>
        ) : (
          <FlatList<PublicSessionDto>
            data={[...sessions.data]}
            keyExtractor={(session) => session.id}
            renderItem={({ item }) => (
              <View style={styles.row}>
                <View style={styles.details}>
                  <Text style={styles.title}>
                    {item.deviceType} · {item.ip}
                  </Text>
                  <Text style={styles.meta} numberOfLines={1}>
                    {item.userAgent}
                  </Text>
                  <Text style={styles.meta}>
                    Last activity: {new Date(item.lastActivityAt).toLocaleString()}
                  </Text>
                </View>
                <SecondaryButton
                  label="Revoke"
                  onPress={() => {
                    revoke.mutate(item.id);
                  }}
                />
              </View>
            )}
            ListEmptyComponent={<Text>No active sessions.</Text>}
          />
        )}
      </Card>
      <SecondaryButton label="Back" onPress={onBack} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  details: { flex: 1 },
  title: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  meta: { fontSize: 12, color: '#64748b' },
});
