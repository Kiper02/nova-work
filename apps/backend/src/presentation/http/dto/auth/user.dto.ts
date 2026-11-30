import { ApiProperty } from '@nestjs/swagger';

export class UserDto {
  @ApiProperty({ type: String, format: 'uuid', example: 'c9d9d0d0-1111-4111-8111-111111111111' })
  id!: string;

  @ApiProperty({ type: String, format: 'email', example: 'user@example.com' })
  email!: string;

  @ApiProperty({ type: String, enum: ['EN', 'RU'], example: 'EN' })
  locale!: 'EN' | 'RU';
}
