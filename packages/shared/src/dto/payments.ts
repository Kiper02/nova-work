export type BeneficiarySubjectType =
  'INDIVIDUAL' | 'SELF_EMPLOYED' | 'SOLE_PROPRIETOR' | 'LEGAL_ENTITY';

export type BeneficiaryVerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export type PaymentDealStatus = 'CREATED' | 'HELD' | 'SPLIT' | 'PAID' | 'FAILED' | 'CANCELLED';

export type DealSplitStatus = 'PENDING' | 'PAID' | 'FAILED';

export type PaymentOperationType = 'HOLD' | 'SPLIT' | 'PAYOUT' | 'STATUS';

export interface IndividualRequisites {
  readonly fullName: string;
  readonly taxId: string;
  readonly accountNumber: string;
  readonly bankName: string;
}

export interface SelfEmployedRequisites {
  readonly fullName: string;
  readonly taxId: string;
  readonly registrationNumber: string;
  readonly accountNumber: string;
  readonly bankName: string;
}

export interface SoleProprietorRequisites {
  readonly legalName: string;
  readonly taxId: string;
  readonly registrationNumber: string;
  readonly accountNumber: string;
  readonly bankName: string;
}

export interface LegalEntityRequisites {
  readonly legalName: string;
  readonly taxId: string;
  readonly registrationNumber: string;
  readonly accountNumber: string;
  readonly bankName: string;
}

export type BeneficiaryRequisites =
  IndividualRequisites | SelfEmployedRequisites | SoleProprietorRequisites | LegalEntityRequisites;

interface BeneficiaryRequestBase {
  readonly providerExternalId?: string;
}

export type CreateBeneficiaryRequestDto =
  | (BeneficiaryRequestBase & {
      readonly subjectType: 'INDIVIDUAL';
      readonly requisites: IndividualRequisites;
    })
  | (BeneficiaryRequestBase & {
      readonly subjectType: 'SELF_EMPLOYED';
      readonly requisites: SelfEmployedRequisites;
    })
  | (BeneficiaryRequestBase & {
      readonly subjectType: 'SOLE_PROPRIETOR';
      readonly requisites: SoleProprietorRequisites;
    })
  | (BeneficiaryRequestBase & {
      readonly subjectType: 'LEGAL_ENTITY';
      readonly requisites: LegalEntityRequisites;
    });

export interface RequisiteSummaryDto {
  readonly holder: string;
  readonly accountMask: string;
  readonly bankName: string;
}

export interface BeneficiaryDto {
  readonly id: string;
  readonly userId: string;
  readonly subjectType: BeneficiarySubjectType;
  readonly verificationStatus: BeneficiaryVerificationStatus;
  readonly providerExternalId: string | null;
  readonly requisiteSummary: RequisiteSummaryDto;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateDealRequestDto {
  readonly beneficiaryId: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly platformFeeMinor: number;
}

export interface CreateDealSplitDto {
  readonly beneficiaryId: string;
  readonly amountMinor: number;
}

export interface SplitDealRequestDto {
  readonly splits: readonly CreateDealSplitDto[];
}

export interface DealSplitDto {
  readonly id: string;
  readonly dealId: string;
  readonly beneficiaryId: string;
  readonly amountMinor: number;
  readonly status: DealSplitStatus;
}

export interface DealDto {
  readonly id: string;
  readonly userId: string;
  readonly taskId?: string | null;
  readonly proposalId?: string | null;
  readonly beneficiaryId?: string | null;
  readonly nominalAccountId: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly platformFeeMinor: number;
  readonly netPayoutMinor: number;
  readonly status: PaymentDealStatus;
  readonly heldAt?: string | null;
  readonly releasedAt?: string | null;
  readonly failureReason?: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly splits: readonly DealSplitDto[];
}

export interface CreateEscrowDealRequestDto {
  readonly taskId: string;
  readonly proposalId: string;
  readonly beneficiaryId: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly platformFeeMinor: number;
}

export interface ReleaseEscrowDealRequestDto {
  readonly taskId?: string;
  readonly reason?: string;
}

export interface ReleaseEscrowDealResultDto {
  readonly deal: DealDto;
}

export interface GatewayOperationResultDto {
  readonly reference: string;
  readonly status: string;
  readonly occurredAt: string;
}

export interface PaymentOperationDto {
  readonly operationKey: string;
  readonly dealId: string;
  readonly type: PaymentOperationType;
  readonly payloadHash: string;
  readonly result: GatewayOperationResultDto;
  readonly createdAt: string;
}
