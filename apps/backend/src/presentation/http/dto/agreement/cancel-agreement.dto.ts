import { ApiProperty } from '@nestjs/swagger';
import {
  AGREEMENT_REASON_MAX_LENGTH,
  AGREEMENT_REASON_MIN_LENGTH,
} from '@shared/constants/index.js';

export class CancelAgreementDto {
  @ApiProperty({
    type: String,
    minLength: AGREEMENT_REASON_MIN_LENGTH,
    maxLength: AGREEMENT_REASON_MAX_LENGTH,
  })
  reason!: string;
}
