import { createHash } from 'node:crypto';
import { ApplicationError } from '../../Core/Domain/Shared/Exceptions/ApplicationError.js';
import type { Session } from '../../Core/Domain/Session/Entities/Session.js';
import type { SessionStorePort } from '../../Core/Ports/SessionStorePort.js';

interface SessionRecord {
  readonly session: Session;
  readonly expiresAtMs: number;
}

function keyFor(sessionId: string): string {
  return createHash('sha256').update(sessionId).digest('hex');
}

function remainingTtlMs(expiresAt: string): number {
  const expiresAtMs = Date.parse(expiresAt);
  if (!Number.isFinite(expiresAtMs)) {
    throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'expiresAt' });
  }
  const remaining = expiresAtMs - Date.now();
  if (remaining <= 0) {
    throw new ApplicationError('AUTH.SESSION_EXPIRED', { field: 'expiresAt' });
  }
  return remaining;
}

export class RedisLikeSessionStore implements SessionStorePort {
  private readonly records = new Map<string, SessionRecord>();

  async save(session: Session): Promise<void> {
    const remaining = remainingTtlMs(session.expiresAt);
    this.records.set(keyFor(session.sessionId), {
      session,
      expiresAtMs: Date.now() + remaining,
    });
  }

  async findById(sessionId: string): Promise<Session | null> {
    if (sessionId.length === 0) {
      return null;
    }
    const key = keyFor(sessionId);
    const record = this.records.get(key);
    if (record === undefined) {
      return null;
    }
    if (record.expiresAtMs <= Date.now()) {
      this.records.delete(key);
      return null;
    }
    return record.session;
  }

  async touch(sessionId: string, expiresAt: string): Promise<Session | null> {
    const current = await this.findById(sessionId);
    if (current === null) {
      return null;
    }
    const updated: Session = {
      ...current,
      expiresAt,
      lastActivityAt: new Date().toISOString(),
    };
    await this.save(updated);
    return updated;
  }

  async revoke(sessionId: string): Promise<boolean> {
    return this.records.delete(keyFor(sessionId));
  }

  async listByUserId(userId: string): Promise<readonly Session[]> {
    const now = Date.now();
    const active: Session[] = [];
    for (const [key, record] of [...this.records.entries()]) {
      if (record.expiresAtMs <= now) {
        this.records.delete(key);
        continue;
      }
      if (record.session.userId === userId) {
        active.push(record.session);
      }
    }
    return active;
  }
}
