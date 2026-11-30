import { ApiProperty } from '@nestjs/swagger';
import { CreateDealSplitDto } from './create-deal-split.dto.js';

export class SplitDealRequestDto {
  @ApiProperty({ type: [CreateDealSplitDto], minItems: 1 })
  splits!: CreateDealSplitDto[];
}
