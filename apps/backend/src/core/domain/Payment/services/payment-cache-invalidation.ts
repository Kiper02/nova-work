import type { CachePort } from '../../../ports/cache.port.js';
import { CacheKeyRegistry } from '../../Shared/services/cache-key-registry.js';
import type { DomainEvent } from '../../Shared/events/domain-event.js';
import { PAYMENT_EVENT_TYPES } from '../events/payment-events.js';

const HANDLED_EVENTS: readonly string[] = [
  PAYMENT_EVENT_TYPES.BENEFICIARY_REGISTERED,
  PAYMENT_EVENT_TYPES.BENEFICIARY_VERIFIED,
  PAYMENT_EVENT_TYPES.DEAL_CREATED,
  PAYMENT_EVENT_TYPES.DEAL_STATUS_CHANGED,
  PAYMENT_EVENT_TYPES.OPERATION_RECORDED,
];

export class PaymentCacheInvalidationSubscriber {
  private readonly cache: CachePort;
  private readonly registry: CacheKeyRegistry;

  constructor(cache: CachePort, registry: CacheKeyRegistry = new CacheKeyRegistry()) {
    this.cache = cache;
    this.registry = registry;
  }

  onEvent(event: DomainEvent): readonly string[] {
    if (!HANDLED_EVENTS.includes(event.eventType)) {
      return [];
    }
    const ownerId = event.payload['userId'];
    if (typeof ownerId !== 'string' || ownerId.length === 0) {
      return [];
    }
    const keys: readonly string[] = [
      this.registry.userProfile(ownerId),
      this.registry.userLocale(ownerId),
      this.registry.reference('beneficiaries', ownerId),
    ];
    void Promise.all(keys.map((key) => this.cache.delete(key))).catch(() => undefined);
    return keys;
  }
}
