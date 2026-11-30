import { z } from 'zod';
import {
  AgreementDtoSchema,
  AgreementListDtoSchema,
  cancelAgreementSchema,
  listMyAgreementsQuerySchema,
  rejectAgreementSchema,
  StatusEventDtoSchema,
} from '../schemas/agreement';

export type RejectAgreementRequestDto = z.infer<typeof rejectAgreementSchema>;
export type CancelAgreementRequestDto = z.infer<typeof cancelAgreementSchema>;
export type ListMyAgreementsQueryDto = z.infer<typeof listMyAgreementsQuerySchema>;
export type AgreementDto = Readonly<z.infer<typeof AgreementDtoSchema>>;
export type AgreementListDto = z.infer<typeof AgreementListDtoSchema>;
export type StatusEventDto = Readonly<z.infer<typeof StatusEventDtoSchema>>;
