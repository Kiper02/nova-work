import { randomUUID } from 'node:crypto';
import type { ErrorContext } from '../../domain/Shared/exceptions/error-code.js';
import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import { splitDealSchema } from '@shared/schemas/payments.js';
import { dealStatusChangedEvent } from '../../domain/Payment/events/payment-events.js';
import { PaymentApplicationError } from '../../domain/Payment/exceptions/payment-application.error.js';
import { PaymentDomainError } from '../../domain/Payment/exceptions/payment-domain.error.js';
import { BeneficiaryEntityService } from '../../domain/Payment/entities/beneficiary.entity.service.js';
import { DealSplitEntityService } from '../../domain/Payment/entities/deal-split.entity.service.js';
import type { DealSplit } from '../../domain/Payment/entities/deal-split.entity.js';
import { assertMinorAmount } from '../../domain/Payment/value-objects/money.js';
import { PaymentDealEntityService } from '../../domain/Payment/entities/payment-deal.entity.service.js';
import { DealStatuses, PaymentOperationTypes } from '../../domain/Payment/enums/payment-status.js';
import type { IBeneficiaryRegistryPort } from '../../ports/beneficiary-registry.port.js';
import type { IPaymentRepositoryPort } from '../../ports/payment-repository.port.js';
import type { IPaymentGatewayPort } from '../../ports/payment-gateway.port.js';
import { PaymentIdempotencyCrypto } from '../../domain/Payment/services/payment-idempotency.crypto.js';
import type { PaymentIdempotencyService } from '../../domain/Payment/services/payment-idempotency.js';
import type { SplitDealInput } from './split-deal.use-case.types.js';

export type { SplitDealInput } from './split-deal.use-case.types.js';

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
    PaymentDealEntityService.assertDealOwner(deal, input.userId);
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
      if (!BeneficiaryEntityService.isVerified(beneficiary)) {
        throw new PaymentApplicationError('PAYMENTS.BENEFICIARY_NOT_VERIFIED', {
          field: 'beneficiaryId',
          beneficiaryId: beneficiary.id,
        });
      }
      splits.push(
        DealSplitEntityService.createDealSplit({
          id: randomUUID(),
          dealId: deal.id,
          beneficiaryId: beneficiary.id,
          amountMinor: item.amountMinor,
        }),
      );
    }
    const total = DealSplitEntityService.sumSplitAmounts(splits);
    if (total !== deal.netPayoutMinor) {
      throw new PaymentApplicationError('PAYMENTS.INVALID_AMOUNT', {
        field: 'splits',
        expected: deal.netPayoutMinor,
        actual: total,
      });
    }

    const splitDeal = replay ? deal : PaymentDealEntityService.transitionDeal(deal, DealStatuses.SPLIT);
    const payloadHash = PaymentIdempotencyCrypto.createPayloadHash({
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
