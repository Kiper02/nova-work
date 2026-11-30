import { All, Controller, Req } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { ApplicationError } from '../../../core/domain/Shared/exceptions/application-error.js';
import type { HttpRequestLike } from '../request.js';

@ApiExcludeController()
@Controller()
export class FallbackController {
  @All('*')
  notFound(@Req() request: HttpRequestLike): never {
    throw new ApplicationError('SYSTEM.NOT_FOUND', { path: request.originalUrl ?? request.url });
  }
}
