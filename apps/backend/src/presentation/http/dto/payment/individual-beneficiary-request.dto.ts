import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IndividualRequisitesDto } from './individual-requisites.dto.js';

export class IndividualBeneficiaryRequestDto {
  @ApiProperty({ type: String, enum: ['INDIVIDUAL'], example: 'INDIVIDUAL' })
  subjectType!: 'INDIVIDUAL';

  @ApiProperty({ type: IndividualRequisitesDto })
  requisites!: IndividualRequisitesDto;

  @ApiPropertyOptional({ type: String, example: 'provider-beneficiary-1' })
  providerExternalId?: string;
}
