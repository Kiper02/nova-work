import { ApplicationError } from '../exceptions/application-error.js';
import type { DomainEvent } from '../events/domain-event.js';

const FORBIDDEN_FRAGMENTS: readonly string[] = [
  'payment',
  'deal',
  'split',
  'operation',
  'money',
  'status',
  'session',
  'requisite',
  'password',
  'token',
];

const IDENTIFIER_PATTERN = /^[A-Za-z0-9_.:-]+$/;
const KEY_PATTERN = /^cache:(user-profile|user-locale|reference):[A-Za-z0-9_.:-]+$/;

export class CacheKeyRegistry {
  userProfile(userId: string): string {
    return this.build('user-profile', userId);
  }

  userLocale(userId: string): string {
    return this.build('user-locale', userId);
  }

  reference(namespace: string, identifier: string): string {
    return this.build(`reference:${namespace}`, identifier);
  }

  isAllowed(key: string): boolean {
    if (!KEY_PATTERN.test(key)) {
      return false;
    }
    const normalized = key.toLowerCase();
    return !FORBIDDEN_FRAGMENTS.some((fragment) => normalized.includes(fragment));
  }

  keysForEvent(event: DomainEvent): readonly string[] {
    if (event.eventType === 'user.locale.changed' || event.eventType === 'user.profile.updated') {
      return [this.userProfile(event.aggregateId), this.userLocale(event.aggregateId)];
    }
    return [];
  }

  private build(target: string, identifier: string): string {
    this.assertIdentifier(target);
    this.assertIdentifier(identifier);
    const key = `cache:${target}:${identifier}`;
    if (!this.isAllowed(key)) {
      throw new ApplicationError('SYSTEM.INVALID_CACHE_KEY', { target });
    }
    return key;
  }

  private assertIdentifier(value: string): void {
    const normalized = value.toLowerCase();
    if (
      value.length === 0 ||
      !IDENTIFIER_PATTERN.test(value) ||
      FORBIDDEN_FRAGMENTS.some((fragment) => normalized.includes(fragment))
    ) {
      throw new ApplicationError('SYSTEM.INVALID_CACHE_KEY', { target: value });
    }
  }
}
