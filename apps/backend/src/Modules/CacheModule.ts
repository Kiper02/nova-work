import type { PostCommitDispatcher } from '../Infrastructure/Persistence/PostCommitDispatcher.js';
import type { CachePort } from '../Core/Ports/CachePort.js';
import { CacheAsideService } from '../Infrastructure/Cache/CacheAsideService.js';
import { CacheKeyRegistry } from '../Core/Domain/Shared/Services/CacheKeyRegistry.js';
import { RedisLikeCacheAdapter } from '../Infrastructure/Cache/RedisCacheAdapter.js';

export class CacheModule {
  readonly registry: CacheKeyRegistry;
  readonly cache: CachePort;
  readonly aside: CacheAsideService;

  constructor(ttlSeconds: number = 60, cache?: CachePort) {
    this.registry = new CacheKeyRegistry();
    this.cache = cache ?? new RedisLikeCacheAdapter(this.registry);
    this.aside = new CacheAsideService(this.cache, ttlSeconds);
  }

  connect(dispatcher: PostCommitDispatcher): () => void {
    return dispatcher.subscribe((event) => {
      for (const key of this.registry.keysForEvent(event)) {
        void this.aside.invalidate(key);
      }
    });
  }
}
