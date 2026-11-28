import { createQueryProvider, type QueryProvider } from './shared/query/query-provider.js';
import { showApiError } from './shared/api/show-api-error.js';
import { showAlert } from './shared/ui/alert.js';
import {
  createInitialLoginScreenModel,
  renderLoginScreen,
  type LoginScreenModel,
} from './screens/login-screen.js';
import {
  createInitialProfileScreenModel,
  renderProfileScreen,
  type ProfileScreenModel,
} from './screens/profile-screen.js';
import {
  createInitialSessionsScreenModel,
  renderSessionsScreen,
  type SessionsScreenModel,
} from './screens/sessions/sessions-screen.js';
import {
  createInitialDealsScreenModel,
  renderDealsScreen,
  type DealsScreenModel,
} from './screens/deals/deals-screen.js';

export type MobileRoute = 'login' | 'profile' | 'sessions' | 'deals';

export interface MobileNavigationState {
  readonly route: MobileRoute;
}

export interface MobileAppState {
  readonly navigation: MobileNavigationState;
  readonly login: LoginScreenModel;
  readonly profile: ProfileScreenModel;
  readonly sessions: SessionsScreenModel;
  readonly deals: DealsScreenModel;
}

export interface MobileAppContext {
  readonly query: QueryProvider;
  readonly now: () => string;
}

export function createMobileAppContext(
  options: { readonly query?: QueryProvider; readonly now?: () => string } = {},
): MobileAppContext {
  return {
    query: options.query ?? createQueryProvider(),
    now: options.now ?? (() => new Date().toISOString()),
  };
}

export function createInitialMobileAppState(): MobileAppState {
  return {
    navigation: { route: 'sessions' },
    login: createInitialLoginScreenModel(),
    profile: createInitialProfileScreenModel(),
    sessions: createInitialSessionsScreenModel(),
    deals: createInitialDealsScreenModel(),
  };
}

export function navigateMobileApp(state: MobileAppState, route: MobileRoute): MobileAppState {
  return { ...state, navigation: { route } };
}

export function renderMobileApp(state: MobileAppState): string {
  switch (state.navigation.route) {
    case 'login':
      return renderLoginScreen(state.login);
    case 'profile':
      return renderProfileScreen(state.profile);
    case 'deals':
      return renderDealsScreen(state.deals);
    case 'sessions':
      return renderSessionsScreen(state.sessions);
  }
}

export function notifyMobileApiError(error: unknown): boolean {
  return showApiError(error);
}

export function notifyMobileAlert(title: string, message: string): void {
  showAlert(title, message);
}

export function createApp(): string {
  return renderMobileApp(createInitialMobileAppState());
}
