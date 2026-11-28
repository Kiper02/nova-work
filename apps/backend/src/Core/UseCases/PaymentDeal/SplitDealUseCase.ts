import { randomUUID } from 'node:crypto';
import type { JsonValue, ErrorContext } from '../../Domain/Shared/Enums/ErrorCode.js';
import type { IUnitOfWork } from '../../Ports/UnitOfWorkPort.js';
import { splitDealSchema } from '@shared/schemas/payments.js';
import { dealStatusChangedEvent } from '../../Domain/PaymentDeal/Events/PaymentEvents.js';
import {
  PaymentApplicationError,
  PaymentDomainError,
} from '../../Domain/PaymentDeal/Exceptions/PaymentError.js';
import { isVerified } from '../../Domain/Beneficiary/Entities/Beneficiary.js';
import {
  createDealSplit,
  sumSplitAmounts,
  type DealSplit,
} from '../../Domain/PaymentDeal/Entities/DealSplit.js';
import { assertMinorAmount } from '../../Domain/PaymentDeal/ValueObjects/Money.js';
import { assertDealOwner, transitionDeal } from '../../Domain/PaymentDeal/Entities/PaymentDeal.js';
import {
  DealStatuses,
  PaymentOperationTypes,
} from '../../Domain/PaymentDeal/Enums/PaymentStatus.js';
import type { IBeneficiaryRegistryPort } from '../../Ports/BeneficiaryRegistryPort.js';
import type { IPaymentRepositoryPort } from '../../Ports/PaymentRepositoryPort.js';
import type { IPaymentGatewayPort } from '../../Ports/PaymentGatewayPort.js';
import {
  createPayloadHash,
  type PaymentIdempotencyService,
} from '../../Domain/PaymentDeal/Services/PaymentIdempotencyService.js';

export interface SplitDealInput {
  readonly userId: string;
  readonly dealId: string;
  readonly splits: readonly { readonly beneficiaryId: string; readonly amountMinor: number }[];
  readonly idempotencyKey: string;
  readonly correlationId: string;
  readonly payload: JsonValue;
}

export class SplitDealUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly registry: IBeneficiaryRegistryPort,
    private readonly repository: IPaymentRepositoryPort,
    private readonly gateway: IPaymentGatewayPort,
    private readonly idempotency: PaymentIdempotencyService,
  ) {}

  async execute(input: SplitDealInput): Promise<readonly DealSplit[]> {
    const parsed = splitDealSchema.safeParse({ splits: input.splits });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const context: ErrorContext = {
        field: issue === undefined ? 'splits' : String(issue.path[0] ?? 'splits'),
        reason: 'invalid-split-request',
      };
      throw new PaymentApplicationError('PAYMENTS.INVALID_AMOUNT', context);
    }

    const deal = await this.repository.findDealById(input.dealId);
    if (deal === null) {
      throw new PaymentApplicationError('PAYMENTS.INVALID_DEAL_STATE', { field: 'dealId' });
    }
    assertDealOwner(deal, input.userId);
    const replay = deal.status === DealStatuses.SPLIT;
    if (!replay && deal.status !== DealStatuses.HELD) {
      throw new PaymentApplicationError('PAYMENTS.INVALID_DEAL_STATE', {
        field: 'status',
        from: deal.status,
      });
    }

    const splits: DealSplit[] = [];
    for (const item of input.splits) {
      try {
        assertMinorAmount(item.amountMinor, 'amountMinor');
      } catch (error) {
        if (error instanceof PaymentDomainError) {
          throw new PaymentApplicationError('PAYMENTS.INVALID_AMOUNT', error.context);
        }
        throw error;
      }
      const beneficiary = await this.registry.findById(item.beneficiaryId);
      if (beneficiary === null || beneficiary.userId !== input.userId) {
        throw new PaymentApplicationError('PAYMENTS.INVALID_REQUISITES', {
          field: 'beneficiaryId',
        });
      }
      if (!isVerified(beneficiary)) {
        throw new PaymentApplicationError('PAYMENTS.BENEFICIARY_NOT_VERIFIED', {
          field: 'beneficiaryId',
          beneficiaryId: beneficiary.id,
        });
      }
      splits.push(
        createDealSplit({
          id: randomUUID(),
          dealId: deal.id,
          beneficiaryId: beneficiary.id,
          amountMinor: item.amountMinor,
        }),
      );
    }
    const total = sumSplitAmounts(splits);
    if (total !== deal.netPayoutMinor) {
      throw new PaymentApplicationError('PAYMENTS.INVALID_AMOUNT', {
        field: 'splits',
        expected: deal.netPayoutMinor,
        actual: total,
      });
    }

    const splitDeal = replay ? deal : transitionDeal(deal, DealStatuses.SPLIT);
    const payloadHash = createPayloadHash({
      dealId: input.dealId,
      type: PaymentOperationTypes.SPLIT,
      operationKey: input.idempotencyKey,
      splits: input.splits,
      payload: input.payload,
    });

    return this.unitOfWork.run(async (context) => {
      if (!replay) {
        for (const split of splits) {
          await this.repository.saveSplit(context, split);
        }
        await this.repository.saveDeal(context, splitDeal);
        context.addEvent(dealStatusChangedEvent(deal.id, deal.userId, input.correlationId));
      }
      await this.idempotency.execute(context, {
        dealId: deal.id,
        userId: deal.userId,
        operationKey: input.idempotencyKey,
        type: PaymentOperationTypes.SPLIT,
        payloadHash,
        correlationId: input.correlationId,
        execute: () =>
          this.gateway.split(splitDeal, splits, input.idempotencyKey, input.correlationId),
      });
      return splits;
    });
  }
}
