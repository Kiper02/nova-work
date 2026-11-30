import type { AppConfig } from '../infrastructure/config/environment.schema.js';
import type { EventDispatcherPort } from '../core/ports/event-dispatcher.port.js';
import type { LocalizationService } from '../presentation/locales/localization.service.js';
import type { LoggerPort } from '../core/ports/logger-port.port.js';
import type { IUnitOfWork } from '../core/ports/unit-of-work.port.js';
import type { SessionStorePort } from '../core/ports/session-store.port.js';
import type { UserRepositoryPort } from '../core/domain/User/repositories/user.repository.js';

export interface AppContext {
  readonly config: AppConfig;
  readonly logger: LoggerPort;
  readonly localization: LocalizationService;
  readonly dispatcher: EventDispatcherPort;
  readonly unitOfWork: IUnitOfWork;
  readonly sessionStore: SessionStorePort;
  readonly users: UserRepositoryPort;
}
