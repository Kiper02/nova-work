import { ApiPropertyOptional } from '@nestjs/swagger';

export class BaseQueryDto {
  @ApiPropertyOptional({ type: Number, default: 1, example: 1, minimum: 1 })
  page: number = 1;

  @ApiPropertyOptional({ type: Number, default: 20, example: 20, minimum: 1, maximum: 100 })
  limit: number = 20;
}
