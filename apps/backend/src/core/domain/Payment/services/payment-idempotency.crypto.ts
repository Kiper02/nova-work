import { createHash } from 'node:crypto';
import type { JsonValue } from '../../Shared/exceptions/error-code.js';

export class PaymentIdempotencyCrypto {
  private static canonicalize(value: JsonValue): string {
    if (value === null || typeof value !== 'object') {
      return JSON.stringify(value);
    }
    if (Array.isArray(value)) {
      return `[${value.map((v) => PaymentIdempotencyCrypto.canonicalize(v)).join(',')}]`;
    }
    const record = value as Readonly<Record<string, JsonValue>>;
    const keys = Object.keys(record).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${PaymentIdempotencyCrypto.canonicalize(record[key] as JsonValue)}`).join(',')}}`;
  }

  static createPayloadHash(payload: JsonValue): string {
    return createHash('sha256').update(PaymentIdempotencyCrypto.canonicalize(payload)).digest('hex');
  }
}
