import { ExternalIdentity } from './external-identity.entity.js';
import type { CreateExternalIdentityInput } from './external-identity.entity.types.js';

export class ExternalIdentityEntityService {
  static createExternalIdentity(input: CreateExternalIdentityInput): ExternalIdentity {
    return new ExternalIdentity(input);
  }

  static isExternalIdentity(value: unknown): value is ExternalIdentity {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    return (
      typeof Reflect.get(value, 'id') === 'string' &&
      typeof Reflect.get(value, 'userId') === 'string' &&
      typeof Reflect.get(value, 'provider') === 'string' &&
      typeof Reflect.get(value, 'providerAccountId') === 'string' &&
      typeof Reflect.get(value, 'linkedAt') === 'string'
    );
  }
}
