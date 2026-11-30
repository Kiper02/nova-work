import type { BeneficiarySubjectType } from '@shared/dto/payments.js';
import type * as React from 'react';
import { ActivityIndicator, ScrollView, Text } from 'react-native';
import { useBeneficiaries } from '../../features/beneficiaries/api/use-beneficiaries.js';
import { Card, Screen, SecondaryButton } from '../../shared/ui/primitives.js';

const SUBJECT_TYPES: readonly BeneficiarySubjectType[] = [
  'INDIVIDUAL',
  'SELF_EMPLOYED',
  'SOLE_PROPRIETOR',
  'LEGAL_ENTITY',
];

export interface BeneficiariesScreenProps {
  readonly onBack: () => void;
}

export function BeneficiariesScreen({ onBack }: BeneficiariesScreenProps): React.JSX.Element {
  const beneficiaries = useBeneficiaries();

  return (
    <Screen>
      <Card title="Beneficiary requisites">
        <Text>Placeholder for payee requisites: {SUBJECT_TYPES.join(', ')}</Text>
        {beneficiaries.isPending ? (
          <ActivityIndicator />
        ) : beneficiaries.isError || beneficiaries.data === undefined ? (
          <Text>Unable to load beneficiaries.</Text>
        ) : beneficiaries.data.length === 0 ? (
          <Text>No beneficiaries yet.</Text>
        ) : (
          <ScrollView>
            {beneficiaries.data.map((beneficiary) => (
              <Text key={beneficiary.id}>
                {beneficiary.holder} · {beneficiary.subjectType} · {beneficiary.accountMask} ·{' '}
                {beneficiary.bankName}
              </Text>
            ))}
          </ScrollView>
        )}
      </Card>
      <SecondaryButton label="Back" onPress={onBack} />
    </Screen>
  );
}
