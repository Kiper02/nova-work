import { ApiProperty } from '@nestjs/swagger';
import { StoredFileDto } from './stored-file.dto.js';

export class StoredFileContentDto extends StoredFileDto {
  @ApiProperty({ type: String, format: 'byte', example: 'SGVsbG8gd29ybGQ=' })
  contentBase64!: string;
}
