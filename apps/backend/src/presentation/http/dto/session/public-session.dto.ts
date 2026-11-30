import { ApiProperty } from '@nestjs/swagger';

export class PublicSessionDto {
  @ApiProperty({ type: String, example: 'sha256:public-session-id' })
  id!: string;

  @ApiProperty({ type: String, enum: ['WEB', 'MOBILE'], example: 'WEB' })
  deviceType!: 'WEB' | 'MOBILE';

  @ApiProperty({ type: String, example: '127.0.0.1' })
  ip!: string;

  @ApiProperty({ type: String, example: 'Mozilla/5.0' })
  userAgent!: string;

  @ApiProperty({ type: String, format: 'date-time', example: '2026-11-29T12:00:00.000Z' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time', example: '2026-11-29T12:05:00.000Z' })
  lastActivityAt!: string;
}
