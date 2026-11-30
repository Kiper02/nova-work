import { ApiProperty } from '@nestjs/swagger';

export class RequisiteSummaryDto {
  @ApiProperty({ type: String, example: 'Ivan Ivanov' })
  holder!: string;

  @ApiProperty({ type: String, example: '****6666' })
  accountMask!: string;

  @ApiProperty({ type: String, example: 'Smoke Bank' })
  bankName!: string;
}
