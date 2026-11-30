import { ApiProperty } from '@nestjs/swagger';

export class CreateDealRequestDto {
  @ApiProperty({ type: String, format: 'uuid', example: 'c9d9d0d0-1111-4111-8111-111111111111' })
  beneficiaryId!: string;

  @ApiProperty({ type: Number, example: 100000 })
  amountMinor!: number;

  @ApiProperty({ type: String, example: 'RUB', pattern: '^[A-Z]{3}$' })
  currency!: string;

  @ApiProperty({ type: Number, example: 5000 })
  platformFeeMinor!: number;
}
