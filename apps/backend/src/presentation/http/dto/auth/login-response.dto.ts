import { ApiProperty } from '@nestjs/swagger';
import { LoginSessionDto } from './login-session.dto.js';
import { UserDto } from './user.dto.js';

export class LoginResponseDto {
  @ApiProperty({ type: UserDto })
  user!: UserDto;

  @ApiProperty({ type: LoginSessionDto })
  session!: LoginSessionDto;
}
