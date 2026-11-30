import { randomUUID } from 'node:crypto';
import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import type { ErrorContext } from '../../domain/Shared/exceptions/error-code.js';
import { createDealSchema } from '@shared/schemas/payments.js';
import { dealCreatedEvent } from '../../domain/Payment/events/payment-events.js';
import { PaymentApplicationError } from '../../domain/Payment/exceptions/payment-application.error.js';
import { PaymentDomainError } from '../../domain/Payment/exceptions/payment-domain.error.js';
import { PaymentDealEntityService } from '../../domain/Payment/entities/payment-deal.entity.service.js';
import type { PaymentDeal } from '../../domain/Payment/entities/payment-deal.entity.js';
import type { IBeneficiaryRegistryPort } from '../../ports/beneficiary-registry.port.js';
import type { IPaymentRepositoryPort } from '../../ports/payment-repository.port.js';
import type { CreateDealInput } from './create-deal.use-case.types.js';

export type { CreateDealInput } from './create-deal.use-case.types.js';
export { CreateDealUseCaseMapper } from './create-deal.use-case.mapper.js';

export class CreateDealUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly registry: IBeneficiaryRegistryPort,
    private readonly repository: IPaymentRepositoryPort,
  ) {}

  async execute(input: CreateDealInput): Promise<PaymentDeal> {
    const parsed = createDealSchema.safeParse({
      beneficiaryId: input.beneficiaryId,
      amountMinor: input.amountMinor,
      currency: input.currency,
      platformFeeMinor: input.platformFeeMinor,
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const context: ErrorContext = {
        field: issue === undefined ? 'amountMinor' : String(issue.path[0] ?? 'amountMinor'),
        reason: 'invalid-money-values',
      };
      throw new PaymentApplicationError('PAYMENTS.INVALID_DEAL_STATE', context);
    }

    const beneficiary = await this.registry.findById(input.beneficiaryId);
    if (beneficiary === null || beneficiary.userId !== input.userId) {
      throw new PaymentApplicationError('PAYMENTS.INVALID_DEAL_STATE', {
        field: 'beneficiaryId',
      });
    }

    let deal: PaymentDeal;
    try {
      deal = PaymentDealEntityService.createPaymentDeal({
        id: randomUUID(),
        userId: input.userId,
        nominalAccountId: `nominal:${input.userId}`,
        amountMinor: input.amountMinor,
        currency: input.currency,
        platformFeeMinor: input.platformFeeMinor,
      });
    } catch (error) {
      if (error instanceof PaymentDomainError && error.code === 'PAYMENTS.INVALID_AMOUNT') {
        throw new PaymentApplicationError('PAYMENTS.INVALID_DEAL_STATE', error.context);
      }
      throw error;
    }

    return this.unitOfWork.run(async (context) => {
      await this.repository.saveDeal(context, deal);
      context.addEvent(dealCreatedEvent(deal.id, deal.userId, input.correlationId));
      return deal;
    });
  }
}
