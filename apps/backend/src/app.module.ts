import {
  GlobalExceptionFilter,
  type ErrorTrackerPort,
} from './Presentation/Http/Filters/GlobalExceptionFilter.js';
import {
  LocalizationService,
  type Locale,
} from './Presentation/Http/Filters/LocalizationService.js';
import type { LoggerPort } from './Core/Ports/LoggerPort.js';

export interface AppModuleProviders {
  readonly localization: LocalizationService;
  readonly exceptionFilter: GlobalExceptionFilter;
}

export interface AppModuleOptions {
  readonly defaultLocale?: Locale | undefined;
  readonly localization?: LocalizationService | undefined;
  readonly logger?: LoggerPort | undefined;
  readonly tracker?: ErrorTrackerPort | undefined;
}

export class AppModule {
  readonly modules: unknown[] = [];
  private currentProviders: AppModuleProviders;

  constructor(options: AppModuleOptions = {}) {
    const defaultLocale = options.defaultLocale ?? 'EN';
    const localization =
      options.localization ?? new LocalizationService({ defaultLocale, logger: options.logger });
    const exceptionFilter = new GlobalExceptionFilter({
      localization,
      defaultLocale,
      logger: options.logger,
      tracker: options.tracker,
    });
    this.currentProviders = { localization, exceptionFilter };
  }

  get providers(): AppModuleProviders {
    return this.currentProviders;
  }

  register(module: unknown): void {
    this.modules.push(module);
  }

  registerLocalization(localization: LocalizationService): void {
    this.currentProviders.exceptionFilter.setLocalization(localization);
    this.currentProviders = { ...this.currentProviders, localization };
  }

  registerErrorProvider(exceptionFilter: GlobalExceptionFilter): void {
    this.currentProviders = { ...this.currentProviders, exceptionFilter };
  }
}
