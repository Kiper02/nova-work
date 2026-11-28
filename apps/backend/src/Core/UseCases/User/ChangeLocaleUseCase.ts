import { randomUUID } from 'node:crypto';
import { ApplicationError } from '../../Domain/Shared/Exceptions/ApplicationError.js';
import {
  isSupportedLocale,
  type Locale,
  type LocaleSource,
} from '../../Domain/Shared/Services/Locale.js';
import { createDomainEvent } from '../../Domain/Shared/Events/DomainEvent.js';
import type { IUnitOfWork } from '../../Ports/UnitOfWorkPort.js';
import type { UserRepositoryPort } from '../../Domain/User/Repositories/UserRepository.js';

export interface ChangeLocaleInput {
  readonly userId: string;
  readonly locale: string;
  readonly correlationId?: string | undefined;
}

export interface ChangeLocaleResult {
  readonly userId: string;
  readonly locale: Locale;
  readonly updatedAt: string;
  readonly correlationId: string;
}

export type LocaleChangeUserRepository = Pick<UserRepositoryPort, 'findById' | 'save'>;

export class ChangeLocaleUseCase {
  constructor(
    private readonly users: LocaleChangeUserRepository,
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(input: ChangeLocaleInput): Promise<ChangeLocaleResult> {
    const normalizedLocale = input.locale.trim().toUpperCase();
    if (!isSupportedLocale(normalizedLocale)) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'locale' });
    }
    if (input.userId.length === 0) {
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', { field: 'userId' });
    }
    const locale: Locale = normalizedLocale;
    const correlationId = input.correlationId ?? randomUUID();
    return this.unitOfWork.run(async (context) => {
      const current = await this.users.findById(input.userId);
      if (current === null) {
        throw new ApplicationError('SYSTEM.NOT_FOUND', { field: 'userId' });
      }
      const previousLocale = current.locale;
      const previousUpdatedAt = current.updatedAt;
      const updatedAt = new Date().toISOString();
      const updated = { ...current, locale, updatedAt };
      const source: LocaleSource = 'PROFILE';
      context.stage({
        name: `user.locale:${input.userId}`,
        apply: () => undefined,
        rollback: () => {
          this.users.save({ ...updated, locale: previousLocale, updatedAt: previousUpdatedAt });
        },
      });
      this.users.save(updated);
      context.addEvent(
        createDomainEvent({
          eventType: 'user.locale.changed',
          aggregateId: input.userId,
          correlationId,
          payload: {
            locale,
            previousLocale,
            source,
          },
        }),
      );
      return { userId: input.userId, locale, updatedAt, correlationId };
    });
  }
}
