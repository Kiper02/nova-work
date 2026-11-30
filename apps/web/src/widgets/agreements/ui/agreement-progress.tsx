'use client';

import type { StatusEventDto } from '@shared/dto/agreement';
import { cancelAgreementSchema, rejectAgreementSchema } from '@shared/schemas/agreement';
import type * as React from 'react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useProfile } from '../../../features/auth/model/use-auth';
import {
  useAcceptAgreementCompletion,
  useAgreement,
  useCancelAgreement,
  useConfirmAgreement,
  useRejectAgreement,
  useSubmitAgreementCompletion,
  type CancelAgreementInput,
  type RejectAgreementInput,
} from '../../../features/agreements/api/use-agreements';
import type { AgreementEntityView } from '../../../entities/agreement/api/agreement-api';
import { apiErrorMessage } from '../../../shared/api/api-error';
import { showApiErrorToast } from '../../../shared/api/use-api-error-toast';
import { zodFormOptions } from '../../../shared/forms/use-zod-form';
import { Button } from '../../../shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../shared/ui/card';
import { FormField } from '../../../shared/ui/form-field';
import { Input } from '../../../shared/ui/input';

export interface AgreementProgressProps {
  readonly agreementId: string;
  readonly currentUserId?: string | undefined;
}

type AgreementRole = 'customer' | 'performer' | 'other' | 'unknown';

function formatDate(value: string): string {
  return new Date(value).toLocaleString();
}

function resolveRole(viewerId: string | undefined, agreement: AgreementEntityView): AgreementRole {
  if (viewerId === undefined) {
    return 'unknown';
  }
  if (viewerId === agreement.customerId) {
    return 'customer';
  }
  if (viewerId === agreement.performerId) {
    return 'performer';
  }
  return 'other';
}

function pendingConfirmation(agreement: AgreementEntityView): string | null {
  if (agreement.status !== 'PENDING_CONFIRMATION') {
    return null;
  }
  if (agreement.customerConfirmedAt === null && agreement.performerConfirmedAt === null) {
    return 'both parties';
  }
  return agreement.customerConfirmedAt === null ? 'customer' : 'performer';
}

export function AgreementStatusHistory({
  events,
}: {
  readonly events: readonly StatusEventDto[];
}): React.JSX.Element {
  if (events.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Status history</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-500">No status events yet.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Status history</CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="divide-y divide-slate-200">
          {events.map((event, index) => (
            <li
              className="space-y-1 border-b border-slate-200 py-2 last:border-b-0"
              key={`${event.occurredAt}-${index}`}
            >
              <p className="text-sm font-medium text-slate-900">
                {event.fromStatus ?? 'created'} → {event.toStatus}
              </p>
              <p className="text-xs text-slate-500">
                Actor: {event.actorId} · {formatDate(event.occurredAt)}
              </p>
              {event.reason === null ? null : (
                <p className="whitespace-pre-wrap text-sm text-slate-700">Reason: {event.reason}</p>
              )}
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

export function AgreementProgress({
  agreementId,
  currentUserId,
}: AgreementProgressProps): React.JSX.Element {
  const agreementQuery = useAgreement(agreementId);
  const profileQuery = useProfile();
  const confirm = useConfirmAgreement();
  const reject = useRejectAgreement();
  const cancel = useCancelAgreement();
  const submitCompletion = useSubmitAgreementCompletion();
  const acceptCompletion = useAcceptAgreementCompletion();
  const rejectForm = useForm<RejectAgreementInput>({
    ...zodFormOptions(rejectAgreementSchema),
    defaultValues: { reason: '' },
  });
  const cancelForm = useForm<CancelAgreementInput>({
    ...zodFormOptions(cancelAgreementSchema),
    defaultValues: { reason: '' },
  });

  const queryError = agreementQuery.error;
  useEffect(() => {
    if (agreementQuery.isError) {
      showApiErrorToast(queryError);
    }
  }, [agreementQuery.isError, queryError]);

  if (agreementQuery.isError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Agreement progress</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-red-600">{apiErrorMessage(queryError)}</p>
        </CardContent>
      </Card>
    );
  }

  const agreement = agreementQuery.data;
  if (agreement === undefined) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Agreement progress</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-500">Loading agreement…</p>
        </CardContent>
      </Card>
    );
  }

  const role = resolveRole(currentUserId ?? profileQuery.data?.id, agreement);
  const awaiting = pendingConfirmation(agreement);
  const activation = agreement.statusEvents.find((event) => event.toStatus === 'ACTIVE');
  const canAct = role !== 'other';
  const canConfirm =
    agreement.status === 'PENDING_CONFIRMATION' &&
    canAct &&
    (role === 'unknown' ||
      (role === 'customer'
        ? agreement.customerConfirmedAt === null
        : agreement.performerConfirmedAt === null));
  const canRejectOrCancel =
    canAct && (agreement.status === 'PENDING_CONFIRMATION' || agreement.status === 'ACTIVE');
  const canSubmitCompletion =
    agreement.status === 'ACTIVE' &&
    agreement.completionSubmittedAt === null &&
    canAct &&
    (role === 'performer' || role === 'unknown');
  const canAcceptCompletion =
    agreement.status === 'ACTIVE' &&
    agreement.completionSubmittedAt !== null &&
    agreement.completedAt === null &&
    canAct &&
    (role === 'customer' || role === 'unknown');

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Agreement {agreement.reference}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
            <span>Status: {agreement.status}</span>
            <span>Customer: {agreement.customerId}</span>
            <span>Performer: {agreement.performerId}</span>
            <span>Task: {agreement.taskId}</span>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1 rounded-md border border-slate-200 p-3">
              <p className="text-xs font-semibold uppercase text-slate-500">Confirmations</p>
              <p className="text-sm text-slate-700">
                Customer:{' '}
                {agreement.customerConfirmedAt === null
                  ? 'pending'
                  : formatDate(agreement.customerConfirmedAt)}
              </p>
              <p className="text-sm text-slate-700">
                Performer:{' '}
                {agreement.performerConfirmedAt === null
                  ? 'pending'
                  : formatDate(agreement.performerConfirmedAt)}
              </p>
              {awaiting === null ? null : (
                <p className="text-sm text-slate-700">Awaiting confirmation: {awaiting}</p>
              )}
              {activation === undefined ? null : (
                <p className="text-sm text-slate-700">
                  Activated: {formatDate(activation.occurredAt)}
                </p>
              )}
            </div>
            <div className="space-y-1 rounded-md border border-slate-200 p-3">
              <p className="text-xs font-semibold uppercase text-slate-500">Completion</p>
              <p className="text-sm text-slate-700">
                Submitted:{' '}
                {agreement.completionSubmittedAt === null
                  ? 'not yet'
                  : formatDate(agreement.completionSubmittedAt)}
              </p>
              <p className="text-sm text-slate-700">
                Completed:{' '}
                {agreement.completedAt === null ? 'not yet' : formatDate(agreement.completedAt)}
              </p>
              <p className="text-sm text-slate-700">
                Target: {formatDate(agreement.completionTargetAt)}
              </p>
            </div>
          </div>
          {agreement.cancellationReason === null ? null : (
            <div className="space-y-1 rounded-md border border-red-200 bg-red-50 p-3">
              <p className="text-xs font-semibold uppercase text-red-700">Cancellation reason</p>
              <p className="whitespace-pre-wrap text-sm text-red-700">
                {agreement.cancellationReason}
              </p>
              {agreement.cancelledAt === null ? null : (
                <p className="text-xs text-red-600">
                  Cancelled: {formatDate(agreement.cancelledAt)}
                </p>
              )}
            </div>
          )}
          {role === 'other' ? (
            <p className="text-sm text-slate-500">You are not a party to this agreement.</p>
          ) : null}
          {agreement.status === 'COMPLETED' || agreement.status === 'CANCELLED' ? (
            <p className="text-sm text-slate-500">
              This agreement is finished; no further actions are available.
            </p>
          ) : null}
        </CardContent>
      </Card>
      {canAct ? (
        <Card>
          <CardHeader>
            <CardTitle>Agreement actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {canConfirm ? (
              <Button
                size="sm"
                disabled={confirm.isPending}
                onClick={() => confirm.mutate(agreement.id)}
              >
                Confirm final terms
              </Button>
            ) : null}
            {canSubmitCompletion ? (
              <Button
                size="sm"
                disabled={submitCompletion.isPending}
                onClick={() => submitCompletion.mutate(agreement.id)}
              >
                Submit completion{role === 'unknown' ? ' (performer)' : ''}
              </Button>
            ) : null}
            {canAcceptCompletion ? (
              <Button
                size="sm"
                disabled={acceptCompletion.isPending}
                onClick={() => acceptCompletion.mutate(agreement.id)}
              >
                Accept completion{role === 'unknown' ? ' (customer)' : ''}
              </Button>
            ) : null}
            {canRejectOrCancel ? (
              <form
                className="space-y-3"
                onSubmit={rejectForm.handleSubmit((values) => {
                  reject.mutate(
                    { agreementId: agreement.id, input: values },
                    { onSuccess: () => rejectForm.reset() },
                  );
                })}
              >
                <FormField
                  name="reject-reason"
                  label="Reason for rejecting final terms"
                  error={rejectForm.formState.errors.reason?.message}
                >
                  <Input id="reject-reason" {...rejectForm.register('reason')} />
                </FormField>
                <Button size="sm" variant="outline" disabled={reject.isPending} type="submit">
                  Reject final terms
                </Button>
              </form>
            ) : null}
            {canRejectOrCancel ? (
              <form
                className="space-y-3"
                onSubmit={cancelForm.handleSubmit((values) => {
                  cancel.mutate(
                    { agreementId: agreement.id, input: values },
                    { onSuccess: () => cancelForm.reset() },
                  );
                })}
              >
                <FormField
                  name="cancel-reason"
                  label="Reason for cancelling the agreement"
                  error={cancelForm.formState.errors.reason?.message}
                >
                  <Input id="cancel-reason" {...cancelForm.register('reason')} />
                </FormField>
                <Button size="sm" variant="destructive" disabled={cancel.isPending} type="submit">
                  Cancel agreement
                </Button>
              </form>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
      <AgreementStatusHistory events={agreement.statusEvents} />
    </div>
  );
}
