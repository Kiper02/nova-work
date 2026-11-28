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

export type CreateBeneficiarySchemaInput = z.infer<typeof createBeneficiarySchema>;
export type CreateDealSchemaInput = z.infer<typeof createDealSchema>;
export type SplitDealSchemaInput = z.infer<typeof splitDealSchema>;
