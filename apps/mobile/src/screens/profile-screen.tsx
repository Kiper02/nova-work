import type * as React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import type { MobileRoute } from '../shared/navigation/routes.js';
import { useLogout, useProfile } from '../features/auth/model/use-auth.js';
import { Card, PrimaryButton, Screen, SecondaryButton } from '../shared/ui/primitives.js';

export interface ProfileScreenProps {
  readonly onNavigate: (route: MobileRoute) => void;
  readonly onUnauthenticated: () => void;
}

export function ProfileScreen({
  onNavigate,
  onUnauthenticated,
}: ProfileScreenProps): React.JSX.Element {
  const profile = useProfile();
  const logout = useLogout();

  return (
    <Screen>
      <Card title="Profile">
        {profile.isPending ? (
          <ActivityIndicator />
        ) : profile.isError || profile.data === undefined ? (
          <Text>Unable to load profile. The session may have expired.</Text>
        ) : (
          <View>
            <Text>Email: {profile.data.email}</Text>
            <Text>Locale: {profile.data.locale}</Text>
          </View>
        )}
      </Card>
      <SecondaryButton label="Active sessions" onPress={() => onNavigate('sessions')} />
      <SecondaryButton label="Beneficiaries" onPress={() => onNavigate('beneficiaries')} />
      <SecondaryButton label="Deals" onPress={() => onNavigate('deals')} />
      <SecondaryButton label="Tasks" onPress={() => onNavigate('tasks')} />
      <PrimaryButton
        label="Log out"
        onPress={() => {
          logout.mutate(undefined, { onSuccess: onUnauthenticated });
        }}
      />
    </Screen>
  );
}
