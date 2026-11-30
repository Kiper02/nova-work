'use client';

import {
  AGREEMENT_STATUSES,
  PERSONAL_PAGE_SIZE,
  type AgreementStatus,
} from '@shared/constants/index';
import Link from 'next/link';
import type * as React from 'react';
import { useEffect, useState } from 'react';
import type { AgreementEntityView } from '../../../entities/agreement/api/agreement-api';
import { useProfile } from '../../../features/auth/model/use-auth';
import { useAgreement, useMyAgreements } from '../../../features/agreements/api/use-agreements';
import { apiErrorMessage } from '../../../shared/api/api-error';
import { showApiErrorToast } from '../../../shared/api/use-api-error-toast';
import { Button } from '../../../shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../shared/ui/card';

type AgreementRole = 'customer' | 'performer' | 'unknown';

function resolveRole(viewerId: string | undefined, agreement: AgreementEntityView): AgreementRole {
  if (viewerId === agreement.customerId) {
    return 'customer';
  }
  if (viewerId === agreement.performerId) {
    return 'performer';
  }
  return 'unknown';
}

function counterparty(
  agreement: AgreementEntityView,
  role: AgreementRole,
  viewerId: string | undefined,
): string {
  if (viewerId === undefined) {
    return `${agreement.customerId} / ${agreement.performerId}`;
  }
  return role === 'customer' ? agreement.performerId : agreement.customerId;
}

function nextAction(agreement: AgreementEntityView, role: AgreementRole): string {
  if (agreement.status === 'PENDING_CONFIRMATION') {
    const confirmed =
      role === 'customer'
        ? agreement.customerConfirmedAt
        : role === 'performer'
          ? agreement.performerConfirmedAt
          : null;
    return confirmed === null ? 'Confirm final terms' : 'Awaiting other party confirmation';
  }
  if (agreement.status === 'ACTIVE') {
    if (agreement.completionSubmittedAt === null) {
      return role === 'performer' ? 'Submit completion' : 'Awaiting performer completion';
    }
    return role === 'customer' ? 'Accept completion' : 'Awaiting customer acceptance';
  }
  return 'No action';
}

function AgreementDetailPanel({
  agreementId,
  viewerId,
  onClose,
}: {
  readonly agreementId: string;
  readonly viewerId: string | undefined;
  readonly onClose: () => void;
}): React.JSX.Element {
  const agreementQuery = useAgreement(agreementId);

  if (agreementQuery.isError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Agreement unavailable</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-red-600">{apiErrorMessage(agreementQuery.error)}</p>
          <Button size="sm" variant="outline" onClick={onClose}>
            Close
          </Button>
        </CardContent>
      </Card>
    );
  }

  const agreement = agreementQuery.data;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Agreement details</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {agreement === undefined ? (
          <p className="text-sm text-slate-500">Loading agreement…</p>
        ) : (
          <>
            <p className="text-sm font-medium text-slate-900">{agreement.reference}</p>
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
              <span>Status: {agreement.status}</span>
              <span>Customer: {agreement.customerId}</span>
              <span>Performer: {agreement.performerId}</span>
              <span>Task: {agreement.taskId}</span>
              <span>Response: {agreement.responseId}</span>
              <span>Next action: {nextAction(agreement, resolveRole(viewerId, agreement))}</span>
              <span>Created: {new Date(agreement.createdAt).toLocaleString()}</span>
              <span>Updated: {new Date(agreement.updatedAt).toLocaleString()}</span>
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
            {agreement.cancellationReason === null ? null : (
              <p className="whitespace-pre-wrap text-sm text-red-700">
                Reason: {agreement.cancellationReason}
              </p>
            )}
            <Link
              className="inline-block text-sm text-slate-700 underline"
              href={`/agreements/${encodeURIComponent(agreement.id)}`}
            >
              Open full agreement
            </Link>
          </>
        )}
        <Button size="sm" variant="outline" onClick={onClose}>
          Close
        </Button>
      </CardContent>
    </Card>
  );
}

export function AgreementList(): React.JSX.Element {
  const [statusFilter, setStatusFilter] = useState<AgreementStatus | ''>('');
  const [page, setPage] = useState(1);
  const [selectedAgreementId, setSelectedAgreementId] = useState<string | null>(null);
  const profileQuery = useProfile();
  const viewerId = profileQuery.data?.id;
  const query = useMyAgreements({
    page,
    limit: PERSONAL_PAGE_SIZE,
    ...(statusFilter === '' ? {} : { status: statusFilter }),
  });
  const agreements = query.data?.data ?? [];
  const meta = query.data?.meta;

  useEffect(() => {
    if (query.isError) {
      showApiErrorToast(query.error);
    }
  }, [query.isError, query.error]);

  function changeStatus(value: string): void {
    setStatusFilter(AGREEMENT_STATUSES.find((status) => status === value) ?? '');
    setPage(1);
    setSelectedAgreementId(null);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>My agreements</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <label
          className="flex flex-col gap-1 text-sm text-slate-600"
          htmlFor="agreement-status-filter"
        >
          Status
          <select
            className="flex h-10 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
            id="agreement-status-filter"
            onChange={(event) => changeStatus(event.target.value)}
            value={statusFilter}
          >
            <option value="">All statuses</option>
            {AGREEMENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
        {query.isError ? (
          <p className="text-sm text-red-600">{apiErrorMessage(query.error)}</p>
        ) : null}
        <p className="text-sm text-slate-500">
          Total: {meta?.total ?? 0} · Page {meta?.page ?? page} of {meta?.totalPages ?? 1}
        </p>
        {agreements.length === 0 ? (
          <p className="text-sm text-slate-500">No agreements.</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {agreements.map((agreement) => {
              const role = resolveRole(viewerId, agreement);
              return (
                <li className="space-y-2 py-4" key={agreement.id}>
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-sm font-medium text-slate-900">{agreement.reference}</p>
                    <span className="shrink-0 rounded bg-slate-100 px-2 py-1 text-xs text-slate-700">
                      {agreement.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span>Counterparty: {counterparty(agreement, role, viewerId)}</span>
                    <span>
                      Amount: {(agreement.amountMinor / 100).toFixed(2)} {agreement.currency}
                    </span>
                    <span>
                      Completion target: {new Date(agreement.completionTargetAt).toLocaleString()}
                    </span>
                    <span>Next action: {nextAction(agreement, role)}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedAgreementId(agreement.id)}
                    >
                      Details
                    </Button>
                    <Link
                      className="text-sm text-slate-700 underline"
                      href={`/agreements/${encodeURIComponent(agreement.id)}`}
                    >
                      Open agreement
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {selectedAgreementId === null ? null : (
          <AgreementDetailPanel
            agreementId={selectedAgreementId}
            viewerId={viewerId}
            onClose={() => setSelectedAgreementId(null)}
          />
        )}
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1 || meta?.hasPrev === false || query.isFetching}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </Button>
          <span className="text-sm text-slate-500">
            Page {meta?.page ?? page} of {meta?.totalPages ?? 1}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={meta?.hasNext !== true || query.isFetching}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
