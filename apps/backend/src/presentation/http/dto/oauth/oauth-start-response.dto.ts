import { ApiProperty } from '@nestjs/swagger';

export class OAuthStartResponseDto {
  @ApiProperty({ type: String, enum: ['provider-a', 'provider-b'], example: 'provider-a' })
  provider!: string;

  @ApiProperty({
    type: String,
    example: 'https://auth.example/provider-a?state=abc&redirect_uri=...',
  })
  authorizationUrl!: string;

  @ApiProperty({ type: String, example: 'state-value' })
  state!: string;
}
