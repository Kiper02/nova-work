import type { Beneficiary } from '../Domain/Beneficiary/Entities/Beneficiary.js';
import type { PaymentDeal } from '../Domain/PaymentDeal/Entities/PaymentDeal.js';
import type { DealSplit } from '../Domain/PaymentDeal/Entities/DealSplit.js';
import type { GatewayOperationResult } from '../Domain/PaymentDeal/Entities/PaymentOperation.js';
import type {
  DealStatus,
  BeneficiaryVerificationStatus,
} from '../Domain/PaymentDeal/Enums/PaymentStatus.js';

export type { GatewayOperationResult } from '../Domain/PaymentDeal/Entities/PaymentOperation.js';

export interface ProviderBeneficiaryRef {
  readonly providerExternalId: string;
}

export interface IPaymentGatewayPort {
  registerBeneficiary(
    beneficiary: Beneficiary,
    correlationId?: string,
  ): Promise<ProviderBeneficiaryRef>;
  getVerificationStatus(
    reference: ProviderBeneficiaryRef,
    correlationId?: string,
  ): Promise<BeneficiaryVerificationStatus>;
  hold(
    deal: PaymentDeal,
    idempotencyKey: string,
    correlationId?: string,
  ): Promise<GatewayOperationResult>;
  split(
    deal: PaymentDeal,
    splits: readonly DealSplit[],
    idempotencyKey: string,
    correlationId?: string,
  ): Promise<GatewayOperationResult>;
  payout(
    deal: PaymentDeal,
    idempotencyKey: string,
    correlationId?: string,
  ): Promise<GatewayOperationResult>;
  getDealStatus(dealId: string, correlationId?: string): Promise<DealStatus>;
}
