import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LegalEntityRequisitesDto } from './legal-entity-requisites.dto.js';

export class LegalEntityBeneficiaryRequestDto {
  @ApiProperty({ type: String, enum: ['LEGAL_ENTITY'], example: 'LEGAL_ENTITY' })
  subjectType!: 'LEGAL_ENTITY';

  @ApiProperty({ type: LegalEntityRequisitesDto })
  requisites!: LegalEntityRequisitesDto;

  @ApiPropertyOptional({ type: String, example: 'provider-beneficiary-1' })
  providerExternalId?: string;
}
