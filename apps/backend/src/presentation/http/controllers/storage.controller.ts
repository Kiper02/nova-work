import { Body, Controller, Get, HttpCode, Inject, Param, Post, Req } from '@nestjs/common';
import {
  ApiBody,
  ApiCookieAuth,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApplicationError } from '../../../core/domain/Shared/exceptions/application-error.js';
import type { JsonValue } from '../../../core/domain/Shared/exceptions/error-code.js';
import type { StorageService } from '../../../infrastructure/adapters/storage/storage.service.js';
import type { AppContext } from '../../../modules/app-context.js';
import { APP_CONTEXT, STORAGE_SERVICE } from '../../../modules/tokens.js';
import { ApiErrorResponses } from '../decorators/api-error-responses.js';
import { StoredFileContentDto } from '../dto/storage/stored-file-content.dto.js';
import { StoredFileDto } from '../dto/storage/stored-file.dto.js';
import { UploadFileRequestDto } from '../dto/storage/upload-file-request.dto.js';
import { StorageMapper } from '../../mappers/storage.mapper.js';
import type { HttpRequestLike } from '../request.js';
import { SessionHttpSupport } from '../session-http.support.js';

@ApiTags('Storage')
@Controller('api/v1/storage/files')
export class StorageController {
  constructor(
    @Inject(APP_CONTEXT) private readonly context: AppContext,
    @Inject(STORAGE_SERVICE) private readonly storageService: StorageService,
  ) {}

  @Post()
  @HttpCode(201)
  @ApiCookieAuth('session-cookie')
  @ApiOperation({ operationId: 'storage.uploadFile', summary: 'Upload a file to storage' })
  @ApiHeader({
    name: 'x-csrf-token',
    required: true,
    description: 'CSRF token returned by login/callback for WEB sessions',
  })
  @ApiBody({ type: UploadFileRequestDto })
  @ApiResponse({ status: 201, description: 'File stored', type: StoredFileDto })
  @ApiErrorResponses([401, 403, 422, 500])
  async upload(@Body() body: unknown, @Req() request: HttpRequestLike): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const input = StorageMapper.toUploadInput(body, session.userId);
    const file = await this.storageService.upload(input);
    return StorageMapper.toResponse(file);
  }

  @Get('*objectKey')
  @HttpCode(200)
  @ApiCookieAuth('session-cookie')
  @ApiOperation({ operationId: 'storage.getFile', summary: 'Download a file by object key' })
  @ApiParam({
    name: 'objectKey',
    type: String,
    description: 'Storage object key, may contain slashes',
  })
  @ApiResponse({
    status: 200,
    description: 'File metadata and base64 content',
    type: StoredFileContentDto,
  })
  @ApiErrorResponses([401, 403, 404, 422, 500])
  async get(
    @Req() request: HttpRequestLike,
    @Param('objectKey') objectKeyParam?: string,
  ): Promise<JsonValue> {
    const objectKey = StorageMapper.toObjectKey(request, objectKeyParam);
    const metadata = await this.storageService.getMetadata(objectKey);
    if (metadata === null) {
      throw new ApplicationError('SYSTEM.NOT_FOUND', { objectKey });
    }
    await SessionHttpSupport.requireFileAccess(this.context, request, metadata);
    const result = await this.storageService.getByObjectKey(objectKey);
    if (result === null) {
      throw new ApplicationError('SYSTEM.NOT_FOUND', { objectKey });
    }
    return StorageMapper.toContentResponse(result.file, result.content);
  }
}
