import { ApiProperty } from '@nestjs/swagger';

export class UploadFileRequestDto {
  @ApiProperty({ type: String, format: 'uuid', example: 'c9d9d0d0-1111-4111-8111-111111111111' })
  ownerId!: string;

  @ApiProperty({ type: String, example: 'private/users/c9d9d0d0/document.pdf' })
  objectKey!: string;

  @ApiProperty({ type: String, example: 'application/pdf' })
  contentType!: string;

  @ApiProperty({ type: String, enum: ['PUBLIC', 'PRIVATE'], example: 'PRIVATE' })
  visibility!: 'PUBLIC' | 'PRIVATE';

  @ApiProperty({ type: String, format: 'byte', example: 'SGVsbG8gd29ybGQ=' })
  contentBase64!: string;
}
