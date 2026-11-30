import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { ApplicationError } from '../../../core/domain/Shared/exceptions/application-error.js';
import type { PasswordHasherPort } from '../../../core/ports/password-hasher.port.js';

const PREFIX = 'scrypt';
const COST = 16_384;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
const MAX_COST = 1_048_576;
const SCRYPT_OPTIONS = { r: 8, p: 1, maxmem: 64 * 1024 * 1024 } as const;

export class BcryptLikePasswordHasherAdapter implements PasswordHasherPort {
  async hash(password: string): Promise<string> {
    if (password.length < 8) {
      throw new ApplicationError('AUTH.WEAK_PASSWORD', { field: 'password', minLength: 8 });
    }
    const salt = randomBytes(SALT_LENGTH);
    const derived = scryptSync(password, salt, KEY_LENGTH, { ...SCRYPT_OPTIONS, N: COST });
    return [PREFIX, String(COST), salt.toString('hex'), derived.toString('hex')].join('$');
  }

  async verify(password: string, passwordHash: string): Promise<boolean> {
    const parts = passwordHash.split('$');
    if (parts.length !== 4 || parts[0] !== PREFIX) {
      return false;
    }
    const cost = Number(parts[1]);
    const saltHex = parts[2] ?? '';
    const hashHex = parts[3] ?? '';
    if (
      !Number.isInteger(cost) ||
      cost < 1 ||
      cost > MAX_COST ||
      !/^[0-9a-f]+$/i.test(saltHex) ||
      !/^[0-9a-f]+$/i.test(hashHex)
    ) {
      return false;
    }
    const expected = Buffer.from(hashHex, 'hex');
    if (expected.length === 0) {
      return false;
    }
    const actual = scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length, {
      ...SCRYPT_OPTIONS,
      N: cost,
    });
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }
}
