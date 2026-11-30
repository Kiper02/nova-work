import { ApiProperty } from '@nestjs/swagger';

export class PaginationMetaDto {
  @ApiProperty({ type: Number, example: 1 })
  page!: number;

  @ApiProperty({ type: Number, example: 20 })
  limit!: number;

  @ApiProperty({ type: Number, example: 40 })
  total!: number;

  @ApiProperty({ type: Number, example: 2 })
  totalPages!: number;

  @ApiProperty({ type: Boolean, example: true })
  hasNext!: boolean;

  @ApiProperty({ type: Boolean, example: false })
  hasPrev!: boolean;
}
