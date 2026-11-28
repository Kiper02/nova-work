import type { AppConfig } from '../Infrastructure/Configuration/EnvironmentSchema.js';
import type { EventDispatcherPort } from '../Core/Ports/EventDispatcherPort.js';
import type { LocalizationService } from '../Presentation/Http/Filters/LocalizationService.js';
import type { RouteRegistry } from '../Presentation/Http/RouteRegistry.js';
import type { LoggerService } from '../Infrastructure/Logging/LoggerService.js';
import type { IUnitOfWork } from '../Core/Ports/UnitOfWorkPort.js';
import type { SessionStorePort } from '../Core/Ports/SessionStorePort.js';

export interface AppContext {
  readonly config: AppConfig;
  readonly routes: RouteRegistry;
  readonly logger: LoggerService;
  readonly localization: LocalizationService;
  readonly dispatcher: EventDispatcherPort;
  readonly unitOfWork: IUnitOfWork;
  readonly sessionStore: SessionStorePort;
}

export interface BackendModule {
  register(context: AppContext): void;
}
