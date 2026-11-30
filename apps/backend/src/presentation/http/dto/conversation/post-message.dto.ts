import { ApiProperty } from '@nestjs/swagger';
import { MESSAGE_MAX_LENGTH, MESSAGE_MIN_LENGTH } from '@shared/constants/index.js';

export class PostMessageDto {
  @ApiProperty({
    type: String,
    minLength: MESSAGE_MIN_LENGTH,
    maxLength: MESSAGE_MAX_LENGTH,
    example: 'Could you clarify the delivery scope?',
  })
  message!: string;
}
