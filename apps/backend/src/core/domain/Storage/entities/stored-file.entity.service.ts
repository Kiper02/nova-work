import { StoredFile } from './stored-file.entity.js';
import type { CreateStoredFileInput } from './stored-file.entity.types.js';

export class StoredFileEntityService {
  static createStoredFile(input: CreateStoredFileInput): StoredFile {
    return new StoredFile(input);
  }

  static isStoredFile(value: unknown): value is StoredFile {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    return (
      typeof Reflect.get(value, 'id') === 'string' &&
      typeof Reflect.get(value, 'ownerId') === 'string' &&
      typeof Reflect.get(value, 'objectKey') === 'string' &&
      typeof Reflect.get(value, 'contentType') === 'string' &&
      typeof Reflect.get(value, 'sizeBytes') === 'number' &&
      (Reflect.get(value, 'visibility') === 'PUBLIC' ||
        Reflect.get(value, 'visibility') === 'PRIVATE') &&
      typeof Reflect.get(value, 'createdAt') === 'string'
    );
  }
}
