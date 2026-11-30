import { ApiPropertyOptional } from '@nestjs/swagger';
import { AGREEMENT_STATUSES, type AgreementStatus } from '@shared/constants/index.js';
import { BaseQueryDto } from '../pagination/base-query.dto.js';

export class ListMyAgreementsQueryDto extends BaseQueryDto {
  @ApiPropertyOptional({ enum: AGREEMENT_STATUSES })
  status?: AgreementStatus;
}
