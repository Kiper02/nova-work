import { ApplicationError } from '../../../core/domain/Shared/exceptions/application-error.js';
import { SessionEntityService } from '../../../core/domain/Session/entities/session.entity.service.js';
import { Session } from '../../../core/domain/Session/entities/session.entity.js';
import type { SessionStorePort } from '../../../core/ports/session-store.port.js';
import { createRedisClient } from './redis.client.factories.js';
import type { RedisClientPort } from './redis.client.types.js';
import { keyFor } from './session-store.adapter.internals.js';
import type { RedisSessionStoreOptions } from './session-store.adapter.types.js';

function isRedisClientPort(value: unknown): value is RedisClientPort {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Partial<Record<keyof RedisClientPort, unknown>>;
  return (
    typeof candidate.get === 'function' &&
    typeof candidate.set === 'function' &&
    typeof candidate.smembers === 'function'
  );
}

function ttlSecondsFor(expiresAt: string): number {
  const expiresAtMs = Date.parse(expiresAt);
  if (!Number.isFinite(expiresAtMs)) {
    throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'expiresAt' });
  }
  const remaining = expiresAtMs - Date.now();
  if (remaining <= 0) {
    throw new ApplicationError('AUTH.SESSION_EXPIRED', { field: 'expiresAt' });
  }
  return Math.max(1, Math.ceil(remaining / 1000));
}

function isExpired(expiresAt: string): boolean {
  const expiresAtMs = Date.parse(expiresAt);
  return !Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now();
}

function normalizeRemoval(value: number | boolean): boolean {
  return typeof value === 'boolean' ? value : value > 0;
}

export class RedisSessionStore implements SessionStorePort {
  private readonly client: RedisClientPort;
  private readonly keyPrefix: string;
  private readonly userIndexPrefix: string;

  constructor(client: RedisClientPort, options?: RedisSessionStoreOptions);
  constructor(url: string, options?: RedisSessionStoreOptions);
  constructor(options?: RedisSessionStoreOptions);
  constructor(
    source: RedisClientPort | string | RedisSessionStoreOptions = {},
    options: RedisSessionStoreOptions = {},
  ) {
    if (isRedisClientPort(source)) {
      this.client = source;
    } else if (typeof source === 'string') {
      this.client = createRedisClient(source);
    } else {
      this.client = source.client ?? createRedisClient();
    }
    const settings = typeof source === 'object' && !isRedisClientPort(source) ? source : options;
    this.keyPrefix = settings.keyPrefix ?? 'session';
    this.userIndexPrefix = settings.userIndexPrefix ?? `${this.keyPrefix}:user`;
  }

  async save(session: Session): Promise<void> {
    const key = this.sessionKey(session.sessionId);
    const previous = await this.findById(session.sessionId);
    if (previous !== null && previous.userId !== session.userId) {
      await this.client.srem(this.userIndexKey(previous.userId), key);
    }
    const ttl = ttlSecondsFor(session.expiresAt);
    await this.client.set(key, JSON.stringify(session));
    await this.client.expire(key, ttl);
    await this.client.sadd(this.userIndexKey(session.userId), key);
  }

  async findById(sessionId: string): Promise<Session | null> {
    if (sessionId.length === 0) {
      return null;
    }
    const raw = await this.client.get(this.sessionKey(sessionId));
    if (raw === null) {
      return null;
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!SessionEntityService.isSession(parsed) || parsed.sessionId !== sessionId || isExpired(parsed.expiresAt)) {
        await this.revoke(sessionId);
        return null;
      }
      return new Session(parsed);
    } catch {
      await this.revoke(sessionId);
      return null;
    }
  }

  async touch(sessionId: string, expiresAt: string): Promise<Session | null> {
    const current = await this.findById(sessionId);
    if (current === null) {
      return null;
    }
    const updated = current.renew(expiresAt);
    await this.save(updated);
    return updated;
  }

  async revoke(sessionId: string): Promise<boolean> {
    const key = this.sessionKey(sessionId);
    const raw = await this.client.get(key);
    let userId: string | undefined;
    if (raw !== null) {
      try {
        const parsed: unknown = JSON.parse(raw);
        if (SessionEntityService.isSession(parsed)) {
          userId = parsed.userId;
        }
      } catch {
        userId = undefined;
      }
    }
    const removed = normalizeRemoval(await this.client.del(key));
    if (userId !== undefined) {
      await this.client.srem(this.userIndexKey(userId), key);
    }
    return removed;
  }

  async listByUserId(userId: string): Promise<readonly Session[]> {
    const indexKey = this.userIndexKey(userId);
    const keys = [...(await this.client.smembers(indexKey))];
    if (keys.length === 0) {
      return [];
    }
    const values = [...(await this.client.mget(...keys))];
    const active: Session[] = [];
    const staleKeys: string[] = [];
    for (let index = 0; index < keys.length; index += 1) {
      const key = keys[index];
      const raw = values[index];
      if (key === undefined) {
        continue;
      }
      if (raw === null || raw === undefined) {
        staleKeys.push(key);
        continue;
      }
      try {
        const parsed: unknown = JSON.parse(raw);
        if (!SessionEntityService.isSession(parsed) || parsed.userId !== userId || isExpired(parsed.expiresAt)) {
          staleKeys.push(key);
          continue;
        }
        active.push(new Session(parsed));
      } catch {
        staleKeys.push(key);
      }
    }
    if (staleKeys.length > 0) {
      await this.client.del(...staleKeys);
      await this.client.srem(indexKey, ...staleKeys);
    }
    return active;
  }

  private sessionKey(sessionId: string): string {
    return `${this.keyPrefix}:${keyFor(sessionId)}`;
  }

  private userIndexKey(userId: string): string {
    return `${this.userIndexPrefix}:${userId}`;
  }
}
