import { randomUUID } from 'node:crypto';
import type { IUnitOfWork } from '../../Ports/UnitOfWorkPort.js';
import type { JsonValue, ErrorContext } from '../../Domain/Shared/Enums/ErrorCode.js';
import { createDealSchema } from '@shared/schemas/payments.js';
import { dealCreatedEvent } from '../../Domain/PaymentDeal/Events/PaymentEvents.js';
import {
  PaymentApplicationError,
  PaymentDomainError,
} from '../../Domain/PaymentDeal/Exceptions/PaymentError.js';
import {
  createPaymentDeal,
  type PaymentDeal,
} from '../../Domain/PaymentDeal/Entities/PaymentDeal.js';
import type { IBeneficiaryRegistryPort } from '../../Ports/BeneficiaryRegistryPort.js';
import type { IPaymentRepositoryPort } from '../../Ports/PaymentRepositoryPort.js';

export interface CreateDealInput {
  readonly userId: string;
  readonly beneficiaryId: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly platformFeeMinor: number;
  readonly correlationId: string;
}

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
      deal = createPaymentDeal({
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

export function dealRequestPayload(input: CreateDealInput): JsonValue {
  return {
    beneficiaryId: input.beneficiaryId,
    amountMinor: input.amountMinor,
    currency: input.currency,
    platformFeeMinor: input.platformFeeMinor,
  };
}
