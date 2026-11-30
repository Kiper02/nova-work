import type { AgreementDto, StatusEventDto } from '@shared/dto/agreement.js';
import {
  AgreementDtoSchema,
  agreementIdSchema,
  cancelAgreementSchema,
  rejectAgreementSchema,
} from '@shared/schemas/agreement.js';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type * as React from 'react';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { z } from 'zod';
import { useProfile } from '../../features/auth/model/use-auth.js';
import {
  agreementReasonFormOptions,
  useAgreement,
} from '../../features/agreements/api/use-agreements.js';
import { getMobileHttpClient } from '../../shared/api/client.js';
import { showApiError } from '../../shared/api/show-api-error.js';
import { invalidateAfterMutation } from '../../shared/query/invalidation.js';
import { Card, Field, PrimaryButton, Screen, SecondaryButton } from '../../shared/ui/primitives.js';

const CURRENT_USER = 'current';

type ReasonFormValues = z.input<typeof rejectAgreementSchema>;

type AgreementAction = 'confirm' | 'reject' | 'cancel' | 'completion' | 'completion/accept';

interface AgreementActionVariables {
  readonly action: AgreementAction;
  readonly reason?: string;
}

export interface AgreementProgressScreenProps {
  readonly agreementId: string;
  readonly onBack: () => void;
  readonly onOpenReview?: () => void;
}

async function postAgreementAction(
  agreementId: string,
  action: AgreementAction,
  reason: string | undefined,
): Promise<AgreementDto> {
  const id = agreementIdSchema.parse(agreementId);
  const body = reason === undefined ? undefined : { reason };
  return AgreementDtoSchema.parse(
    await getMobileHttpClient().post(`/agreements/${encodeURIComponent(id)}/${action}`, body),
  );
}

function statusEventText(event: StatusEventDto): string {
  const reason = event.reason === null ? '' : ` · Reason: ${event.reason}`;
  return `${event.fromStatus ?? 'created'} → ${event.toStatus} · ${event.actorId} · ${event.occurredAt}${reason}`;
}

export function AgreementProgressScreen({
  agreementId,
  onBack,
  onOpenReview,
}: AgreementProgressScreenProps): React.JSX.Element {
  const query = useAgreement(agreementId);
  const profileQuery = useProfile();
  const client = useQueryClient();
  const actionMutation = useMutation({
    mutationFn: ({ action, reason }: AgreementActionVariables) =>
      postAgreementAction(agreementId, action, reason),
    onSuccess: async (agreement) => {
      await invalidateAfterMutation(
        client,
        'agreement-updated',
        CURRENT_USER,
        agreement.taskId,
        agreement.responseId,
        agreement.id,
      );
    },
    onError: showApiError,
  });
  const reasonForm = useForm<ReasonFormValues>({
    ...agreementReasonFormOptions,
    defaultValues: { reason: '' },
  });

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
  const viewerId = profileQuery.data?.id;
  const isCustomer =
    viewerId !== undefined && agreement !== undefined && viewerId === agreement.customerId;
  const isPerformer =
    viewerId !== undefined && agreement !== undefined && viewerId === agreement.performerId;
  const isParty = isCustomer || isPerformer;
  const pending = agreement?.status === 'PENDING_CONFIRMATION';
  const active = agreement?.status === 'ACTIVE';
  const canConfirm =
    pending &&
    isParty &&
    (isCustomer
      ? agreement?.customerConfirmedAt === null
      : agreement?.performerConfirmedAt === null);
  const canReject = pending && isParty;
  const canCancel = isParty && (pending || active);
  const canSubmitCompletion = active && isPerformer && agreement?.completionSubmittedAt === null;
  const canAcceptCompletion =
    active &&
    isCustomer &&
    agreement?.completionSubmittedAt !== undefined &&
    agreement.completionSubmittedAt !== null;
  const pendingConfirmations: string[] = [];
  if (agreement?.status === 'PENDING_CONFIRMATION') {
    if (agreement.customerConfirmedAt === null) {
      pendingConfirmations.push('customer');
    }
    if (agreement.performerConfirmedAt === null) {
      pendingConfirmations.push('performer');
    }
  }

  return (
    <Screen>
      <Card title="Agreement progress">
        {query.isPending ? (
          <ActivityIndicator />
        ) : query.isError || agreement === undefined ? (
          <Text>Unable to load agreement.</Text>
        ) : (
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>{agreement.reference}</Text>
            <Text>{`Status: ${agreement.status}`}</Text>
            <Text>{`Customer: ${agreement.customerId}`}</Text>
            <Text>{`Performer: ${agreement.performerId}`}</Text>
            <Text style={styles.sectionTitle}>Final terms</Text>
            <Text>{`Scope: ${agreement.scope}`}</Text>
            <Text>{`Amount: ${agreement.amountMinor} ${agreement.currency}`}</Text>
            <Text>{`Completion target: ${agreement.completionTargetAt}`}</Text>
            <Text style={styles.sectionTitle}>Confirmation and completion</Text>
            <Text>{`Customer confirmed: ${agreement.customerConfirmedAt ?? 'pending'}`}</Text>
            <Text>{`Performer confirmed: ${agreement.performerConfirmedAt ?? 'pending'}`}</Text>
            <Text>{`Completion submitted: ${agreement.completionSubmittedAt ?? 'pending'}`}</Text>
            <Text>{`Completed: ${agreement.completedAt ?? 'pending'}`}</Text>
            {pending && pendingConfirmations.length > 0 ? (
              <Text>{`Waiting for: ${pendingConfirmations.join(', ')}`}</Text>
            ) : null}
            {agreement.cancelledAt === null ? null : (
              <Text>{`Cancelled: ${agreement.cancelledAt}`}</Text>
            )}
            {agreement.cancellationReason === null ? null : (
              <Text>{`Cancellation reason: ${agreement.cancellationReason}`}</Text>
            )}
            {canReject || canCancel ? (
              <Controller
                control={reasonForm.control}
                name="reason"
                render={({ field, fieldState }) => (
                  <Field label="Reason" error={fieldState.error?.message}>
                    <TextInput
                      editable={!actionMutation.isPending}
                      multiline
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      style={[styles.input, styles.multiline]}
                      value={field.value}
                    />
                  </Field>
                )}
              />
            ) : null}
            {canConfirm ? (
              <PrimaryButton
                label="Confirm final terms"
                disabled={actionMutation.isPending}
                onPress={() => {
                  actionMutation.mutate({ action: 'confirm' });
                }}
              />
            ) : null}
            {canReject ? (
              <PrimaryButton
                label="Reject final terms"
                disabled={actionMutation.isPending}
                onPress={() => {
                  reasonForm.handleSubmit((values) => {
                    const input = rejectAgreementSchema.parse(values);
                    actionMutation.mutate(
                      { action: 'reject', reason: input.reason },
                      { onSuccess: () => reasonForm.reset() },
                    );
                  })();
                }}
              />
            ) : null}
            {canCancel ? (
              <PrimaryButton
                label="Cancel agreement"
                disabled={actionMutation.isPending}
                onPress={() => {
                  reasonForm.handleSubmit((values) => {
                    const input = cancelAgreementSchema.parse(values);
                    actionMutation.mutate(
                      { action: 'cancel', reason: input.reason },
                      { onSuccess: () => reasonForm.reset() },
                    );
                  })();
                }}
              />
            ) : null}
            {canSubmitCompletion ? (
              <PrimaryButton
                label="Submit completion"
                disabled={actionMutation.isPending}
                onPress={() => {
                  actionMutation.mutate({ action: 'completion' });
                }}
              />
            ) : null}
            {canAcceptCompletion ? (
              <PrimaryButton
                label="Accept completion"
                disabled={actionMutation.isPending}
                onPress={() => {
                  actionMutation.mutate({ action: 'completion/accept' });
                }}
              />
            ) : null}
            {!isParty ? <Text>You are not a party to this agreement.</Text> : null}
            {isParty &&
            !canConfirm &&
            !canReject &&
            !canCancel &&
            !canSubmitCompletion &&
            !canAcceptCompletion ? (
              <Text>No actions are available in the current status.</Text>
            ) : null}
            <Text style={styles.sectionTitle}>Status history</Text>
            {agreement.statusEvents.length === 0 ? (
              <Text>No status events yet.</Text>
            ) : (
              <View style={styles.history}>
                {agreement.statusEvents.map((event, index) => (
                  <Text key={`${event.occurredAt}-${index}`}>{statusEventText(event)}</Text>
                ))}
              </View>
            )}
          </ScrollView>
        )}
      </Card>
      {onOpenReview === undefined ? null : (
        <SecondaryButton label="Review terms" onPress={onOpenReview} />
      )}
      <SecondaryButton label="Back" onPress={onBack} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: '600', color: '#0f172a' },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: '#334155', marginTop: 12 },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#ffffff',
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  history: { gap: 6 },
});
