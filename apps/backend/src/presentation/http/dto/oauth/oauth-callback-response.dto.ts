import { ApiProperty } from '@nestjs/swagger';
import { UserDto } from '../auth/user.dto.js';
import { OAuthCallbackSessionDto } from './oauth-callback-session.dto.js';

export class OAuthCallbackResponseDto {
  @ApiProperty({ type: UserDto })
  user!: UserDto;

  @ApiProperty({ type: OAuthCallbackSessionDto })
  session!: OAuthCallbackSessionDto;

  @ApiProperty({ type: String, format: 'uuid', example: 'c9d9d0d0-1111-4111-8111-111111111111' })
  linkedIdentityId!: string;
}
