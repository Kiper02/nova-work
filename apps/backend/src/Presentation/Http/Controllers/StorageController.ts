import { randomUUID } from 'node:crypto';
import { ApplicationError } from '../../../Core/Domain/Shared/Exceptions/ApplicationError.js';
import type { HttpRequestLike, RouteRegistry, RouteResult } from '../RouteRegistry.js';
import type { JsonValue } from '../../../Core/Domain/Shared/Enums/ErrorCode.js';
import type {
  FileVisibility,
  StoredFile,
} from '../../../Core/Domain/Shared/Entities/StoredFile.js';
import type { StorageService } from '../../../Infrastructure/Storage/StorageService.js';
import { PrivateFileGuard } from '../Guards/PrivateFileGuard.js';
import { requireSession } from '../Guards/SessionGuard.js';
import type { AppContext } from '../../../Modules/AppContext.js';

interface UploadBody {
  readonly ownerId?: unknown;
  readonly objectKey?: unknown;
  readonly contentType?: unknown;
  readonly visibility?: unknown;
  readonly contentBase64?: unknown;
}

const STORAGE_PREFIX = '/api/v1/storage/files/';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field });
  }
  return value;
}

function asVisibility(value: unknown): FileVisibility {
  if (value === 'PUBLIC' || value === 'PRIVATE') {
    return value;
  }
  throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'visibility' });
}

function decodeBase64(value: string): Uint8Array {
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

function storedFileJson(file: StoredFile): Readonly<Record<string, JsonValue>> {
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

function getObjectKey(request: HttpRequestLike): string {
  const param = request.params?.objectKey;
  if (typeof param === 'string' && param.trim().length > 0) {
    return param;
  }
  const path = (request.url.split('?')[0] ?? '').trim();
  if (path.startsWith(STORAGE_PREFIX)) {
    const key = decodeURIComponent(path.slice(STORAGE_PREFIX.length));
    if (key.trim().length > 0) {
      return key;
    }
  }
  throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'objectKey' });
}

export class StorageController {
  constructor(
    private readonly context: AppContext,
    private readonly storageService: StorageService,
    private readonly privateFileGuard: PrivateFileGuard,
  ) {}

  registerRoutes(routes: RouteRegistry): void {
    routes.register('POST', '/api/v1/storage/files', (request) => this.upload(request));
    routes.register('GET', '/api/v1/storage/files/:objectKey*', (request) => this.get(request));
  }

  async upload(request: HttpRequestLike): Promise<RouteResult> {
    const session = await requireSession(this.context, request);
    const body = this.parseUploadBody(request.body);
    if (body.ownerId !== session.userId) {
      throw new ApplicationError('AUTH.FORBIDDEN', { ownerId: body.ownerId });
    }
    const file = await this.storageService.upload({
      ownerId: body.ownerId,
      objectKey: body.objectKey,
      contentType: body.contentType,
      visibility: body.visibility,
      content: body.content,
      id: randomUUID(),
    });
    return {
      status: 201,
      body: storedFileJson(file),
    };
  }

  async get(request: HttpRequestLike): Promise<RouteResult> {
    const objectKey = getObjectKey(request);
    const metadata = await this.storageService.getMetadata(objectKey);
    if (metadata === null) {
      throw new ApplicationError('SYSTEM.NOT_FOUND', { objectKey });
    }
    await this.privateFileGuard.requireAccess(request, metadata);
    const result = await this.storageService.getByObjectKey(objectKey);
    if (result === null) {
      throw new ApplicationError('SYSTEM.NOT_FOUND', { objectKey });
    }
    return {
      status: 200,
      body: {
        ...storedFileJson(result.file),
        contentBase64: Buffer.from(result.content).toString('base64'),
      },
    };
  }

  private parseUploadBody(body: unknown): {
    readonly ownerId: string;
    readonly objectKey: string;
    readonly contentType: string;
    readonly visibility: FileVisibility;
    readonly content: Uint8Array;
  } {
    if (!isRecord(body)) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'body' });
    }
    const raw = body as UploadBody;
    const ownerId = asString(raw.ownerId, 'ownerId');
    const objectKey = asString(raw.objectKey, 'objectKey');
    const contentType = asString(raw.contentType, 'contentType');
    const visibility = asVisibility(raw.visibility);
    const contentBase64 = asString(raw.contentBase64, 'contentBase64');
    return {
      ownerId,
      objectKey,
      contentType,
      visibility,
      content: decodeBase64(contentBase64),
    };
  }
}
