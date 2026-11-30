import { randomUUID } from 'node:crypto';
import { ApplicationError } from '../../core/domain/Shared/exceptions/application-error.js';
import type { JsonValue } from '../../core/domain/Shared/exceptions/error-code.js';
import type { StoredFile } from '../../core/domain/Storage/entities/stored-file.entity.js';
import type { FileVisibility } from '../../core/domain/Storage/entities/stored-file.entity.types.js';
import type { HttpRequestLike } from '../http/request.js';
import { requestUrl } from '../http/request.js';
import { HttpMapper } from './http.mapper.js';
import type { UploadInput } from './storage.mapper.types.js';

export type { UploadInput } from './storage.mapper.types.js';

const STORAGE_PREFIX = '/api/v1/storage/files/';

interface UploadBody {
  readonly ownerId?: unknown;
  readonly objectKey?: unknown;
  readonly contentType?: unknown;
  readonly visibility?: unknown;
  readonly contentBase64?: unknown;
}

export class StorageMapper {
  static toUploadInput(body: unknown, ownerId: string): UploadInput {
    if (!StorageMapper.isRecord(body)) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'body' });
    }
    const raw = body as UploadBody;
    const bodyOwnerId = StorageMapper.asString(raw.ownerId, 'ownerId');
    const objectKey = StorageMapper.asString(raw.objectKey, 'objectKey');
    const contentType = StorageMapper.asString(raw.contentType, 'contentType');
    const visibility = StorageMapper.asVisibility(raw.visibility);
    const contentBase64 = StorageMapper.asString(raw.contentBase64, 'contentBase64');
    const content = StorageMapper.decodeBase64(contentBase64);
    if (bodyOwnerId !== ownerId) {
      throw new ApplicationError('AUTH.FORBIDDEN', { ownerId: bodyOwnerId });
    }
    return {
      id: randomUUID(),
      ownerId: bodyOwnerId,
      objectKey,
      contentType,
      visibility,
      content,
    };
  }

  static toObjectKey(request: HttpRequestLike, fromParam?: string): string {
    if (typeof fromParam === 'string' && fromParam.trim().length > 0) {
      return fromParam;
    }
    const param = request.params?.objectKey;
    if (typeof param === 'string' && param.trim().length > 0) {
      return param;
    }
    const path = requestUrl(request).split('?')[0]?.trim() ?? '';
    if (path.startsWith(STORAGE_PREFIX)) {
      const key = decodeURIComponent(path.slice(STORAGE_PREFIX.length));
      if (key.trim().length > 0) {
        return key;
      }
    }
    throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'objectKey' });
  }

  static toResponse(storedFile: StoredFile): JsonValue {
    return HttpMapper.toJsonBody(StorageMapper.toStoredFileJson(storedFile));
  }

  static toContentResponse(storedFile: StoredFile, content: Uint8Array): JsonValue {
    return HttpMapper.toJsonBody({
      ...StorageMapper.toStoredFileJson(storedFile),
      contentBase64: Buffer.from(content).toString('base64'),
    });
  }

  private static toStoredFileJson(file: StoredFile): Readonly<Record<string, JsonValue>> {
    return {
      id: file.id,
      ownerId: file.ownerId,
      objectKey: file.objectKey,
      contentType: file.contentType,
      sizeBytes: file.sizeBytes,
      visibility: file.visibility,
      createdAt: file.createdAt,
    };
  }

  private static isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  private static asString(value: unknown, field: string): string {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field });
    }
    return value;
  }

  private static asVisibility(value: unknown): FileVisibility {
    if (value === 'PUBLIC' || value === 'PRIVATE') {
      return value;
    }
    throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'visibility' });
  }

  private static decodeBase64(value: string): Uint8Array {
    try {
      const bytes = Buffer.from(value, 'base64');
      if (bytes.length === 0 && value.length > 0) {
        throw new Error('empty');
      }
      return new Uint8Array(bytes);
    } catch {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'contentBase64' });
    }
  }
}
