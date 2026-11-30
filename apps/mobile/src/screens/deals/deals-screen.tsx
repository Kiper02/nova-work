import type * as React from 'react';
import { Text } from 'react-native';
import { Card, Screen, SecondaryButton } from '../../shared/ui/primitives.js';

export interface DealsScreenProps {
  readonly onBack: () => void;
}

export function DealsScreen({ onBack }: DealsScreenProps): React.JSX.Element {
  return (
    <Screen>
      <Card title="Deals">
        <Text>Payment deal creation is available through the shared deal API.</Text>
      </Card>
      <SecondaryButton label="Back" onPress={onBack} />
    </Screen>
  );
}
