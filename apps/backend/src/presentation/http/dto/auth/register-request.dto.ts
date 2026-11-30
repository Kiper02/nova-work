import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterRequestDto {
  @ApiProperty({ type: String, format: 'email', example: 'user@example.com' })
  email!: string;

  @ApiProperty({ type: String, format: 'password', example: 'Password123!', minLength: 8 })
  password!: string;

  @ApiPropertyOptional({ type: String, enum: ['EN', 'RU'], example: 'EN' })
  locale?: 'EN' | 'RU';
}
