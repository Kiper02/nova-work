'use client';

import { zodFormOptions } from '../../../shared/forms/use-zod-form';
import { createDealSchema } from '@shared/schemas/payments';
import type * as React from 'react';
import { useForm } from 'react-hook-form';
import { useCreateDeal } from '../../../features/deals/api/use-deals';
import { Button } from '../../../shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../shared/ui/card';
import { FormField } from '../../../shared/ui/form-field';
import { Input } from '../../../shared/ui/input';

type DealFormValues = {
  readonly beneficiaryId: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly platformFeeMinor: number;
};

export function DealWizard(): React.JSX.Element {
  const createDeal = useCreateDeal();
  const form = useForm<DealFormValues>({
    ...zodFormOptions(createDealSchema),
    defaultValues: {
      beneficiaryId: '',
      amountMinor: 0,
      currency: 'RUB',
      platformFeeMinor: 0,
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create deal</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit((values) => {
            createDeal.mutate(values);
          })}
        >
          <FormField
            name="beneficiaryId"
            label="Beneficiary ID"
            error={form.formState.errors.beneficiaryId?.message}
          >
            <Input id="beneficiaryId" {...form.register('beneficiaryId')} />
          </FormField>
          <FormField
            name="amountMinor"
            label="Amount (minor units)"
            error={form.formState.errors.amountMinor?.message}
          >
            <Input
              id="amountMinor"
              type="number"
              {...form.register('amountMinor', { valueAsNumber: true })}
            />
          </FormField>
          <FormField
            name="platformFeeMinor"
            label="Platform fee (minor units)"
            error={form.formState.errors.platformFeeMinor?.message}
          >
            <Input
              id="platformFeeMinor"
              type="number"
              {...form.register('platformFeeMinor', { valueAsNumber: true })}
            />
          </FormField>
          <Button type="submit" disabled={createDeal.isPending}>
            Create
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
