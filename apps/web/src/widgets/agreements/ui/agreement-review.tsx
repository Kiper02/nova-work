'use client';

import type { StatusEventDto } from '@shared/dto/agreement';
import { rejectAgreementSchema } from '@shared/schemas/agreement';
import type * as React from 'react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import {
  useAgreement,
  useConfirmAgreement,
  useRejectAgreement,
  type RejectAgreementInput,
} from '../../../features/agreements/api/use-agreements';
import { apiErrorMessage } from '../../../shared/api/api-error';
import { showApiErrorToast } from '../../../shared/api/use-api-error-toast';
import { zodFormOptions } from '../../../shared/forms/use-zod-form';
import { Button } from '../../../shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../shared/ui/card';
import { FormField } from '../../../shared/ui/form-field';
import { Input } from '../../../shared/ui/input';

export interface AgreementReviewProps {
  readonly agreementId: string;
}

function renderStatusEvent(event: StatusEventDto, index: number): React.JSX.Element {
  return (
    <li
      className="space-y-1 border-b border-slate-200 py-2 last:border-b-0"
      key={`${event.occurredAt}-${index}`}
    >
      <p className="text-sm font-medium text-slate-900">
        {event.fromStatus ?? 'created'} → {event.toStatus}
      </p>
      <p className="text-xs text-slate-500">
        Actor: {event.actorId} · {new Date(event.occurredAt).toLocaleString()}
      </p>
      {event.reason === null ? null : (
        <p className="whitespace-pre-wrap text-sm text-slate-700">Reason: {event.reason}</p>
      )}
    </li>
  );
}

export function AgreementReview({ agreementId }: AgreementReviewProps): React.JSX.Element {
  const agreementQuery = useAgreement(agreementId);
  const confirm = useConfirmAgreement();
  const reject = useRejectAgreement();
  const rejectForm = useForm<RejectAgreementInput>({
    ...zodFormOptions(rejectAgreementSchema),
    defaultValues: { reason: '' },
  });
  const agreement = agreementQuery.data;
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
          <CardTitle>Agreement unavailable</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-red-600">{apiErrorMessage(queryError)}</p>
        </CardContent>
      </Card>
    );
  }

  if (agreement === undefined) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Agreement</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-500">Loading agreement…</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Agreement {agreement.reference}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
            <span>Status: {agreement.status}</span>
            <span>Customer: {agreement.customerId}</span>
            <span>Performer: {agreement.performerId}</span>
            <span>Task: {agreement.taskId}</span>
            <span>Response: {agreement.responseId}</span>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1 rounded-md border border-slate-200 p-3">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Original response terms
              </p>
              <p className="text-sm text-slate-700">
                Price: {(agreement.responsePriceMinor / 100).toFixed(2)} {agreement.currency}
              </p>
              <p className="text-sm text-slate-700">
                Completion: {new Date(agreement.responseCompletionAt).toLocaleString()}
              </p>
              <p className="whitespace-pre-wrap text-sm text-slate-700">
                {agreement.responseMessage}
              </p>
            </div>
            <div className="space-y-1 rounded-md border border-slate-200 p-3">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Final agreement terms
              </p>
              <p className="text-sm text-slate-700">
                Amount: {(agreement.amountMinor / 100).toFixed(2)} {agreement.currency}
              </p>
              <p className="text-sm text-slate-700">
                Completion target: {new Date(agreement.completionTargetAt).toLocaleString()}
              </p>
              <p className="whitespace-pre-wrap text-sm text-slate-700">{agreement.scope}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-500">
            <span>
              Customer confirmed:{' '}
              {agreement.customerConfirmedAt === null
                ? 'pending'
                : new Date(agreement.customerConfirmedAt).toLocaleString()}
            </span>
            <span>
              Performer confirmed:{' '}
              {agreement.performerConfirmedAt === null
                ? 'pending'
                : new Date(agreement.performerConfirmedAt).toLocaleString()}
            </span>
            {agreement.cancelledAt === null ? null : (
              <span>Cancelled: {new Date(agreement.cancelledAt).toLocaleString()}</span>
            )}
            {agreement.cancellationReason === null ? null : (
              <span>Reason: {agreement.cancellationReason}</span>
            )}
          </div>
          {agreement.status === 'PENDING_CONFIRMATION' ? (
            <div className="space-y-4 border-t border-slate-200 pt-4">
              <Button
                size="sm"
                disabled={confirm.isPending}
                onClick={() => confirm.mutate(agreement.id)}
              >
                Confirm final terms
              </Button>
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
                  name="reason"
                  label="Reason for rejecting final terms"
                  error={rejectForm.formState.errors.reason?.message}
                >
                  <Input id="reason" {...rejectForm.register('reason')} />
                </FormField>
                <Button size="sm" variant="outline" disabled={reject.isPending} type="submit">
                  Reject final terms
                </Button>
              </form>
            </div>
          ) : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Status history</CardTitle>
        </CardHeader>
        <CardContent>
          {agreement.statusEvents.length === 0 ? (
            <p className="text-sm text-slate-500">No status events yet.</p>
          ) : (
            <ol className="divide-y divide-slate-200">
              {agreement.statusEvents.map(renderStatusEvent)}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
