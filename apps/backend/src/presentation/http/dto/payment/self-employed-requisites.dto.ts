import { ApiProperty } from '@nestjs/swagger';

export class SelfEmployedRequisitesDto {
  @ApiProperty({ type: String, example: 'Ivan Ivanov' })
  fullName!: string;

  @ApiProperty({ type: String, example: '1234567890' })
  taxId!: string;

  @ApiProperty({ type: String, example: 'REG-1' })
  registrationNumber!: string;

  @ApiProperty({ type: String, example: '12345666' })
  accountNumber!: string;

  @ApiProperty({ type: String, example: 'Smoke Bank' })
  bankName!: string;
}
