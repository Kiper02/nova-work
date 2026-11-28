import { createQueryProvider, type QueryProvider } from '../shared/query/query-provider.js';
import { toaster, type Toaster } from '../shared/ui/toaster.js';

export interface WebLayoutModel {
  readonly providers: readonly ['QueryProvider', 'FormProvider', 'Toaster'];
  readonly toaster: Toaster;
  readonly locale: 'EN' | 'RU';
}

export interface WebLayoutOptions {
  readonly queryProvider?: QueryProvider;
  readonly locale?: 'EN' | 'RU';
}

export function createWebLayout(options: WebLayoutOptions = {}): WebLayoutModel {
  const queryProvider = options.queryProvider ?? createQueryProvider();
  void queryProvider;
  return {
    providers: ['QueryProvider', 'FormProvider', 'Toaster'],
    toaster,
    locale: options.locale ?? 'EN',
  };
}

export const webLayout: WebLayoutModel = createWebLayout();
