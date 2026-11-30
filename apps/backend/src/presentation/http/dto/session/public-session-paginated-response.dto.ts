import { ApiProperty } from '@nestjs/swagger';
import { PaginationMetaDto } from '../pagination/pagination-meta.dto.js';
import { PublicSessionDto } from './public-session.dto.js';

export class PublicSessionPaginatedResponseDto {
  @ApiProperty({ type: [PublicSessionDto] })
  data!: PublicSessionDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}
