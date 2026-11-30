import { z } from 'zod';

const identifier = z.string().uuid();
const taxId = z.string().regex(/^\d{10,12}$/);
const accountNumber = z.string().regex(/^\d{4,34}$/);
const bankName = z.string().min(2).max(120);
const holderName = z.string().min(2).max(160);
const registrationNumber = z.string().min(2).max(64);
const providerExternalId = z.string().min(1).max(128);

const individualRequisites = z
  .object({
    fullName: holderName,
    taxId,
    accountNumber,
    bankName,
  })
  .strict();

const selfEmployedRequisites = z
  .object({
    fullName: holderName,
    taxId,
    registrationNumber,
    accountNumber,
    bankName,
  })
  .strict();

const legalRequisites = z
  .object({
    legalName: holderName,
    taxId,
    registrationNumber,
    accountNumber,
    bankName,
  })
  .strict();

export const createBeneficiarySchema = z.discriminatedUnion('subjectType', [
  z
    .object({
      subjectType: z.literal('INDIVIDUAL'),
      requisites: individualRequisites,
      providerExternalId: providerExternalId.optional(),
    })
    .strict(),
  z
    .object({
      subjectType: z.literal('SELF_EMPLOYED'),
      requisites: selfEmployedRequisites,
      providerExternalId: providerExternalId.optional(),
    })
    .strict(),
  z
    .object({
      subjectType: z.literal('SOLE_PROPRIETOR'),
      requisites: legalRequisites,
      providerExternalId: providerExternalId.optional(),
    })
    .strict(),
  z
    .object({
      subjectType: z.literal('LEGAL_ENTITY'),
      requisites: legalRequisites,
      providerExternalId: providerExternalId.optional(),
    })
    .strict(),
]);

export const paymentCurrencySchema = z.string().regex(/^[A-Z]{3}$/);

export const createDealSchema = z
  .object({
    beneficiaryId: identifier,
    amountMinor: z.number().int().positive().safe(),
    currency: paymentCurrencySchema,
    platformFeeMinor: z.number().int().nonnegative().safe(),
  })
  .strict()
  .refine((value) => value.platformFeeMinor < value.amountMinor, {
    message: 'platformFeeMinor must be less than amountMinor',
    path: ['platformFeeMinor'],
  });

export const createDealSplitSchema = z
  .object({
    beneficiaryId: identifier,
    amountMinor: z.number().int().positive().safe(),
  })
  .strict();

export const splitDealSchema = z
  .object({
    splits: z.array(createDealSplitSchema).min(1),
  })
  .strict();

export const idempotencyKeySchema = z
  .string()
  .min(8)
  .max(128)
  .regex(/^[A-Za-z0-9_.:-]+$/);

export const createEscrowDealSchema = z
  .object({
    taskId: z.string().uuid(),
    proposalId: z.string().uuid(),
    beneficiaryId: z.string().uuid(),
    amountMinor: z.number().int().positive().safe(),
    currency: paymentCurrencySchema,
    platformFeeMinor: z.number().int().nonnegative().safe(),
  })
  .strict()
  .refine((value) => value.platformFeeMinor < value.amountMinor, {
    message: 'platformFeeMinor must be less than amountMinor',
    path: ['platformFeeMinor'],
  });

export const releaseEscrowDealSchema = z
  .object({
    taskId: z.string().uuid().optional(),
    reason: z.string().max(500).optional(),
  })
  .strict();

const beneficiarySubjectType = z.enum([
  'INDIVIDUAL',
  'SELF_EMPLOYED',
  'SOLE_PROPRIETOR',
  'LEGAL_ENTITY',
]);

const beneficiaryVerificationStatus = z.enum(['PENDING', 'VERIFIED', 'REJECTED']);

export const BeneficiaryDtoSchema = z
  .object({
    id: identifier,
    userId: identifier,
    subjectType: beneficiarySubjectType,
    verificationStatus: beneficiaryVerificationStatus,
    providerExternalId: z.string().nullable(),
    requisiteSummary: z
      .object({
        holder: z.string(),
        accountMask: z.string(),
        bankName: z.string(),
      })
      .strict(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .strict();

export const BeneficiaryListDtoSchema = z.array(BeneficiaryDtoSchema);

export const DealSplitDtoSchema = z
  .object({
    id: identifier,
    dealId: identifier,
    beneficiaryId: identifier,
    amountMinor: z.number().int().positive().safe(),
    status: z.enum(['PENDING', 'PAID', 'FAILED']),
  })
  .strict();

export const DealDtoSchema = z
  .object({
    id: identifier,
    userId: identifier,
    taskId: identifier.nullable().optional(),
    proposalId: identifier.nullable().optional(),
    beneficiaryId: identifier.nullable().optional(),
    nominalAccountId: z.string(),
    amountMinor: z.number().int().positive().safe(),
    currency: paymentCurrencySchema,
    platformFeeMinor: z.number().int().nonnegative().safe(),
    netPayoutMinor: z.number().int().nonnegative().safe(),
    status: z.enum(['CREATED', 'HELD', 'SPLIT', 'PAID', 'FAILED', 'CANCELLED']),
    heldAt: z.string().nullable().optional(),
    releasedAt: z.string().nullable().optional(),
    failureReason: z.string().nullable().optional(),
    createdAt: z.string(),
    updatedAt: z.string(),
    splits: z.array(DealSplitDtoSchema).default([]),
  })
  .strict();

export type CreateBeneficiarySchemaInput = z.infer<typeof createBeneficiarySchema>;
export type CreateDealSchemaInput = z.infer<typeof createDealSchema>;
export type SplitDealSchemaInput = z.infer<typeof splitDealSchema>;
export type CreateEscrowDealSchemaInput = z.infer<typeof createEscrowDealSchema>;
export type ReleaseEscrowDealSchemaInput = z.infer<typeof releaseEscrowDealSchema>;
