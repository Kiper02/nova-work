'use client';

import type { BeneficiarySubjectType } from '@shared/dto/payments';
import type * as React from 'react';
import { useBeneficiaries } from '../../../features/beneficiaries/api/use-beneficiaries';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../shared/ui/card';

const SUBJECT_TYPES: readonly BeneficiarySubjectType[] = [
  'INDIVIDUAL',
  'SELF_EMPLOYED',
  'SOLE_PROPRIETOR',
  'LEGAL_ENTITY',
];

export function BeneficiaryPlaceholder(): React.JSX.Element {
  const beneficiaries = useBeneficiaries();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Beneficiary requisites</CardTitle>
        <CardDescription>
          Placeholder for managing payee details. Supported subject types:{' '}
          {SUBJECT_TYPES.join(', ')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {beneficiaries.isPending ? (
          <p className="text-sm text-slate-500">Loading beneficiaries…</p>
        ) : beneficiaries.isError || beneficiaries.data === undefined ? (
          <p className="text-sm text-red-600">Unable to load beneficiaries.</p>
        ) : beneficiaries.data.length === 0 ? (
          <p className="text-sm text-slate-500">No beneficiaries yet.</p>
        ) : (
          <ul className="space-y-2">
            {beneficiaries.data.map((beneficiary) => (
              <li className="rounded-md border border-slate-200 p-3" key={beneficiary.id}>
                <p className="text-sm font-medium">{beneficiary.holder}</p>
                <p className="text-xs text-slate-500">
                  {beneficiary.subjectType} · {beneficiary.accountMask} · {beneficiary.bankName}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
