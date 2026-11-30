import type { Beneficiary } from '../domain/Payment/entities/beneficiary.entity.js';
import type { DealSplit } from '../domain/Payment/entities/deal-split.entity.js';
import type { PaymentDeal } from '../domain/Payment/entities/payment-deal.entity.js';
import type {
  BeneficiaryVerificationStatus,
  DealStatus,
} from '../domain/Payment/enums/payment-status.js';
import type {
  GatewayOperationResult,
  ProviderBeneficiaryRef,
} from './payment-gateway.port.types.js';

export abstract class IPaymentGatewayPort {
  abstract registerBeneficiary(
    beneficiary: Beneficiary,
    correlationId?: string,
  ): Promise<ProviderBeneficiaryRef>;
  abstract getVerificationStatus(
    reference: ProviderBeneficiaryRef,
    correlationId?: string,
  ): Promise<BeneficiaryVerificationStatus>;
  abstract hold(
    deal: PaymentDeal,
    idempotencyKey: string,
    correlationId?: string,
  ): Promise<GatewayOperationResult>;
  abstract split(
    deal: PaymentDeal,
    splits: readonly DealSplit[],
    idempotencyKey: string,
    correlationId?: string,
  ): Promise<GatewayOperationResult>;
  abstract payout(
    deal: PaymentDeal,
    idempotencyKey: string,
    correlationId?: string,
  ): Promise<GatewayOperationResult>;
  abstract getDealStatus(dealId: string, correlationId?: string): Promise<DealStatus>;
}
