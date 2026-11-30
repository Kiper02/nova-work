import { ApiProperty } from '@nestjs/swagger';

export class ChangeLocaleRequestDto {
  @ApiProperty({
    type: String,
    enum: ['EN', 'RU'],
    example: 'RU',
    description: 'Locale is normalized to upper case',
  })
  locale!: 'EN' | 'RU';
}
