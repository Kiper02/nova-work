import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SelfEmployedRequisitesDto } from './self-employed-requisites.dto.js';

export class SelfEmployedBeneficiaryRequestDto {
  @ApiProperty({ type: String, enum: ['SELF_EMPLOYED'], example: 'SELF_EMPLOYED' })
  subjectType!: 'SELF_EMPLOYED';

  @ApiProperty({ type: SelfEmployedRequisitesDto })
  requisites!: SelfEmployedRequisitesDto;

  @ApiPropertyOptional({ type: String, example: 'provider-beneficiary-1' })
  providerExternalId?: string;
}
