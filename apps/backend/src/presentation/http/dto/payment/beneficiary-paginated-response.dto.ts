import { ApiProperty } from '@nestjs/swagger';
import { PaginationMetaDto } from '../pagination/pagination-meta.dto.js';
import { BeneficiaryDto } from './beneficiary.dto.js';

export class BeneficiaryPaginatedResponseDto {
  @ApiProperty({ type: [BeneficiaryDto] })
  data!: BeneficiaryDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}
