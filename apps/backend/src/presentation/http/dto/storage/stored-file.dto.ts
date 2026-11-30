import { ApiProperty } from '@nestjs/swagger';

export class StoredFileDto {
  @ApiProperty({ type: String, format: 'uuid', example: 'c9d9d0d0-1111-4111-8111-111111111111' })
  id!: string;

  @ApiProperty({ type: String, format: 'uuid', example: 'c9d9d0d0-1111-4111-8111-111111111111' })
  ownerId!: string;

  @ApiProperty({ type: String, example: 'private/users/c9d9d0d0/document.pdf' })
  objectKey!: string;

  @ApiProperty({ type: String, example: 'application/pdf' })
  contentType!: string;

  @ApiProperty({ type: Number, example: 1024 })
  sizeBytes!: number;

  @ApiProperty({ type: String, enum: ['PUBLIC', 'PRIVATE'], example: 'PRIVATE' })
  visibility!: 'PUBLIC' | 'PRIVATE';

  @ApiProperty({ type: String, format: 'date-time', example: '2026-11-29T12:00:00.000Z' })
  createdAt!: string;
}
