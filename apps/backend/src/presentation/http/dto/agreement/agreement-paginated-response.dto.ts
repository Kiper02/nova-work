import { ApiProperty } from '@nestjs/swagger';
import { PaginationMetaDto } from '../pagination/pagination-meta.dto.js';
import { AgreementResponseDto } from './agreement-response.dto.js';

export class AgreementPaginatedResponseDto {
  @ApiProperty({ type: [AgreementResponseDto] })
  data!: AgreementResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}
