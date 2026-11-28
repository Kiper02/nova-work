import { createDealSchema, splitDealSchema } from '@shared/schemas/payments.js';
import type { CreateDealRequestDto, SplitDealRequestDto } from '@shared/dto/payments.js';
import { useZodForm, type ZodFormResult } from '../../../shared/forms/use-zod-form.js';
import type { DealsFacade } from '../../../features/deals/api/use-deals.js';

export interface DealWizardDependencies {
  readonly deals: DealsFacade;
  readonly keys: Readonly<{
    hold: string;
    split: string;
    payout: string;
  }>;
}

export interface DealWizardModel {
  readonly steps: readonly ['deal', 'hold', 'split', 'payout'];
  validateCreate(input: unknown): ZodFormResult<unknown>;
  validateSplit(input: unknown): ZodFormResult<unknown>;
  execute(
    dealInput: CreateDealRequestDto,
    splitInput: SplitDealRequestDto,
  ): Promise<readonly string[]>;
}

export function DealWizard(dependencies: DealWizardDependencies): DealWizardModel {
  const createForm = useZodForm(createDealSchema);
  const splitForm = useZodForm(splitDealSchema);
  return {
    steps: ['deal', 'hold', 'split', 'payout'],
    validateCreate: (input) => createForm.validate(input),
    validateSplit: (input) => splitForm.validate(input),
    async execute(
      dealInput: CreateDealRequestDto,
      splitInput: SplitDealRequestDto,
    ): Promise<readonly string[]> {
      const deal = await dependencies.deals.create(dealInput);
      await dependencies.deals.hold(deal.id, dependencies.keys.hold);
      await dependencies.deals.split(deal.id, dependencies.keys.split, splitInput);
      const paid = await dependencies.deals.payout(deal.id, dependencies.keys.payout);
      return [deal.id, paid.status];
    },
  };
}
