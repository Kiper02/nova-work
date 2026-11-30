import { ApiProperty } from '@nestjs/swagger';

export class CreateDealSplitDto {
  @ApiProperty({ type: String, format: 'uuid', example: 'c9d9d0d0-1111-4111-8111-111111111111' })
  beneficiaryId!: string;

  @ApiProperty({ type: Number, example: 50000 })
  amountMinor!: number;
}
