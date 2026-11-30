import type { AgreementStatus } from '@shared/constants/index.js';
import type { AgreementDto, StatusEventDto } from '@shared/dto/agreement.js';
import type { ListMyAgreementsQueryDto } from '@shared/dto/agreement.js';

export type AgreementRecord = AgreementDto;

export interface AgreementStatusEventRecord extends StatusEventDto {
  readonly id: string;
  readonly agreementId: string;
}

export type ListMyAgreementsQuery = Omit<ListMyAgreementsQueryDto, 'page' | 'limit'> & {
  readonly page: number;
  readonly limit: number;
};

export type AgreementStatusFilter = AgreementStatus | undefined;
