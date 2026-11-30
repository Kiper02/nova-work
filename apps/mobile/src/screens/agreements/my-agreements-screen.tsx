import {
  AGREEMENT_STATUSES,
  PERSONAL_PAGE_SIZE,
  type AgreementStatus,
} from '@shared/constants/index.js';
import type * as React from 'react';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useProfile } from '../../features/auth/model/use-auth.js';
import { useAgreement, useAgreements } from '../../features/agreements/api/use-agreements.js';
import type { AgreementView } from '../../entities/agreement/api/agreement-api.js';
import { ApiError } from '../../shared/api/api-error.js';
import { extractApiError, showApiError } from '../../shared/api/show-api-error.js';
import { Card, PrimaryButton, Screen, SecondaryButton } from '../../shared/ui/primitives.js';

export interface MyAgreementsScreenProps {
  readonly onBack: () => void;
  readonly onOpenAgreement: (agreementId: string) => void;
}

export interface AgreementDetailScreenProps {
  readonly agreementId: string;
  readonly onBack: () => void;
  readonly onOpenProgress?: () => void;
}

function serverMessage(error: unknown): string | undefined {
  return extractApiError(error)?.message;
}

function notFoundOrDenied(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 404 || error.status === 403);
}

function counterparty(agreement: AgreementView, viewerId: string | undefined): string {
  if (viewerId === agreement.customerId) {
    return `Performer: ${agreement.performerId}`;
  }
  if (viewerId === agreement.performerId) {
    return `Customer: ${agreement.customerId}`;
  }
  return `Parties: ${agreement.customerId} / ${agreement.performerId}`;
}

function nextAction(agreement: AgreementView, viewerId: string | undefined): string {
  if (agreement.status === 'PENDING_CONFIRMATION') {
    const isCustomer = viewerId === agreement.customerId;
    const isPerformer = viewerId === agreement.performerId;
    if (
      (isCustomer && agreement.customerConfirmedAt === null) ||
      (isPerformer && agreement.performerConfirmedAt === null)
    ) {
      return 'Confirm final terms';
    }
    return 'Await other confirmation';
  }
  if (agreement.status === 'ACTIVE') {
    if (viewerId === agreement.performerId && agreement.completionSubmittedAt === null) {
      return 'Submit completion';
    }
    if (viewerId === agreement.customerId && agreement.completionSubmittedAt !== null) {
      return 'Accept completion';
    }
    return 'Track progress';
  }
  return 'View details';
}

export function MyAgreementsScreen({
  onBack,
  onOpenAgreement,
}: MyAgreementsScreenProps): React.JSX.Element {
  const [status, setStatus] = useState<AgreementStatus | undefined>(undefined);
  const [page, setPage] = useState(1);
  const profileQuery = useProfile();
  const query = useAgreements({
    page,
    limit: PERSONAL_PAGE_SIZE,
    ...(status === undefined ? {} : { status }),
  });
  const meta = query.data?.meta;
  const agreements = query.data?.data ?? [];
  const totalPages = Math.max(1, meta?.totalPages ?? 1);

  useEffect(() => {
    if (query.isError) {
      showApiError(query.error);
    }
  }, [query.isError, query.error]);

  useEffect(() => {
    if (profileQuery.isError) {
      showApiError(profileQuery.error);
    }
  }, [profileQuery.isError, profileQuery.error]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  return (
    <Screen>
      <Card title="My agreements">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.row}>
            <SecondaryButton
              label="Any status"
              onPress={() => {
                setStatus(undefined);
                setPage(1);
              }}
            />
            {AGREEMENT_STATUSES.map((candidate) => (
              <SecondaryButton
                key={candidate}
                label={candidate}
                onPress={() => {
                  setStatus(candidate);
                  setPage(1);
                }}
              />
            ))}
          </View>
        </ScrollView>
        <View style={styles.summary}>
          <Text>{`Total: ${meta?.total ?? 0}`}</Text>
          <Text>{`Page ${meta?.page ?? page} of ${totalPages}`}</Text>
        </View>
        {query.isPending ? (
          <ActivityIndicator />
        ) : query.isError || query.data === undefined ? (
          <Text style={styles.error}>
            {serverMessage(query.error) ??
              (notFoundOrDenied(query.error) ? '' : 'Unable to load agreements.')}
          </Text>
        ) : agreements.length === 0 ? (
          <Text>No agreements found.</Text>
        ) : (
          <ScrollView style={styles.list}>
            {agreements.map((agreement) => (
              <View key={agreement.id} style={styles.agreement}>
                <Text style={styles.title}>{agreement.reference}</Text>
                <Text>{`Status: ${agreement.status}`}</Text>
                <Text>{counterparty(agreement, profileQuery.data?.id)}</Text>
                <Text>{`Amount: ${agreement.amountMinor} ${agreement.currency}`}</Text>
                <Text>{`Completion target: ${agreement.completionTargetAt}`}</Text>
                <Text>{`Next action: ${nextAction(agreement, profileQuery.data?.id)}`}</Text>
                {agreement.cancellationReason === null ? null : (
                  <Text>{`Cancellation reason: ${agreement.cancellationReason}`}</Text>
                )}
                <PrimaryButton label="Open details" onPress={() => onOpenAgreement(agreement.id)} />
              </View>
            ))}
          </ScrollView>
        )}
        <View style={styles.pagination}>
          <PrimaryButton
            label="Previous"
            disabled={page <= 1 || meta?.hasPrev !== true || query.isFetching}
            onPress={() => setPage((current) => Math.max(1, current - 1))}
          />
          <PrimaryButton
            label="Next"
            disabled={meta?.hasNext !== true || query.isFetching}
            onPress={() => setPage((current) => current + 1)}
          />
        </View>
      </Card>
      <SecondaryButton label="Back" onPress={onBack} />
    </Screen>
  );
}

export function AgreementDetailScreen({
  agreementId,
  onBack,
  onOpenProgress,
}: AgreementDetailScreenProps): React.JSX.Element {
  const query = useAgreement(agreementId);
  const profileQuery = useProfile();

  useEffect(() => {
    if (query.isError) {
      showApiError(query.error);
    }
  }, [query.isError, query.error]);

  useEffect(() => {
    if (profileQuery.isError) {
      showApiError(profileQuery.error);
    }
  }, [profileQuery.isError, profileQuery.error]);

  const agreement = query.data;

  return (
    <Screen>
      <Card title="Agreement details">
        {query.isPending ? (
          <ActivityIndicator />
        ) : query.isError || agreement === undefined ? (
          <Text style={styles.error}>
            {serverMessage(query.error) ??
              (notFoundOrDenied(query.error) ? '' : 'Unable to load agreement.')}
          </Text>
        ) : (
          <ScrollView style={styles.detail}>
            <Text style={styles.title}>{agreement.reference}</Text>
            <Text>{`Status: ${agreement.status}`}</Text>
            <Text>{counterparty(agreement, profileQuery.data?.id)}</Text>
            <Text>{`Scope: ${agreement.scope}`}</Text>
            <Text>{`Amount: ${agreement.amountMinor} ${agreement.currency}`}</Text>
            <Text>{`Completion target: ${agreement.completionTargetAt}`}</Text>
            <Text>{`Next action: ${nextAction(agreement, profileQuery.data?.id)}`}</Text>
            <Text style={styles.sectionTitle}>Original response terms</Text>
            <Text>{`Price: ${agreement.responsePriceMinor} ${agreement.currency}`}</Text>
            <Text>{`Completion: ${agreement.responseCompletionAt}`}</Text>
            <Text>{agreement.responseMessage}</Text>
            <Text style={styles.sectionTitle}>Confirmation</Text>
            <Text>{`Customer confirmed: ${agreement.customerConfirmedAt ?? 'pending'}`}</Text>
            <Text>{`Performer confirmed: ${agreement.performerConfirmedAt ?? 'pending'}`}</Text>
            <Text>{`Completion submitted: ${agreement.completionSubmittedAt ?? 'pending'}`}</Text>
            <Text>{`Completed: ${agreement.completedAt ?? 'pending'}`}</Text>
            {agreement.cancellationReason === null ? null : (
              <Text>{`Cancellation reason: ${agreement.cancellationReason}`}</Text>
            )}
            <Text>{`Status events: ${agreement.statusEvents.length}`}</Text>
          </ScrollView>
        )}
      </Card>
      {onOpenProgress === undefined ? null : (
        <SecondaryButton label="Progress" onPress={onOpenProgress} />
      )}
      <SecondaryButton label="Back" onPress={onBack} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  summary: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  list: { maxHeight: 340 },
  detail: { maxHeight: 420 },
  agreement: { gap: 4, paddingVertical: 12, borderBottomWidth: 1, borderColor: '#e2e8f0' },
  title: { fontSize: 16, fontWeight: '600', color: '#0f172a' },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: '#334155', marginTop: 12 },
  pagination: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  error: { color: '#dc2626' },
});
