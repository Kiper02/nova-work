import { ApiProperty } from '@nestjs/swagger';

export class LoginRequestDto {
  @ApiProperty({ type: String, format: 'email', example: 'user@example.com' })
  email!: string;

  @ApiProperty({ type: String, format: 'password', example: 'Password123!' })
  password!: string;

  @ApiProperty({ type: String, enum: ['WEB', 'MOBILE'], example: 'WEB' })
  clientType!: 'WEB' | 'MOBILE';
}
