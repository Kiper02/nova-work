import { API_PREFIX, SESSION_COOKIE_NAME } from '@shared/constants/index';
import { CookieTransport } from './cookie-transport';
import { SessionCsrfTokenStore } from './csrf';
import { HttpClient } from './http-client';

let client: HttpClient | null = null;

export function getWebHttpClient(): HttpClient {
  if (client === null) {
    const secure = typeof window !== 'undefined' && window.location.protocol === 'https:';
    client = new HttpClient({
      baseUrl: API_PREFIX,
      transport: new CookieTransport(SESSION_COOKIE_NAME, secure),
      csrf: new SessionCsrfTokenStore(),
      onSessionExpired: () => {
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          window.location.assign('/login');
        }
      },
    });
  }
  return client;
}
