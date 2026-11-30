import { randomUUID } from 'node:crypto';
import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import { isSupportedLocale, type Locale, type LocaleSource } from '../../domain/Shared/value-objects/locale.js';
import { createDomainEvent } from '../../domain/Shared/events/domain-event.js';
import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import { User } from '../../domain/User/entities/user.entity.js';
import type {
  ChangeLocaleInput,
  ChangeLocaleResult,
  LocaleChangeUserRepository,
} from './change-locale.use-case.types.js';

export type {
  ChangeLocaleInput,
  ChangeLocaleResult,
  LocaleChangeUserRepository,
} from './change-locale.use-case.types.js';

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
      const updated = new User({ ...current, locale, updatedAt });
      const rolledBack = new User({
        ...current,
        locale: previousLocale,
        updatedAt: previousUpdatedAt,
      });
      const source: LocaleSource = 'PROFILE';
      context.stage({
        name: `user.locale:${input.userId}`,
        apply: () => undefined,
        rollback: async () => {
          await this.users.save(rolledBack);
        },
      });
      await this.users.save(updated);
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
