import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SoleProprietorRequisitesDto } from './sole-proprietor-requisites.dto.js';

export class SoleProprietorBeneficiaryRequestDto {
  @ApiProperty({ type: String, enum: ['SOLE_PROPRIETOR'], example: 'SOLE_PROPRIETOR' })
  subjectType!: 'SOLE_PROPRIETOR';

  @ApiProperty({ type: SoleProprietorRequisitesDto })
  requisites!: SoleProprietorRequisitesDto;

  @ApiPropertyOptional({ type: String, example: 'provider-beneficiary-1' })
  providerExternalId?: string;
}
