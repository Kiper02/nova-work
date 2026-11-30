import { API_PREFIX } from '@shared/constants/index.js';
import { HeaderTransport } from './header-transport.js';
import { HttpClient } from './http-client.js';
import { showApiError } from './show-api-error.js';
import { sessionStorage } from '../storage/session.storage.js';

const baseUrl = process.env['EXPO_PUBLIC_API_BASE_URL'] ?? `http://localhost:3001${API_PREFIX}`;

export const headerTransport = new HeaderTransport(sessionStorage);

let client: HttpClient | null = null;

export function getMobileHttpClient(): HttpClient {
  if (client === null) {
    client = new HttpClient({
      baseUrl,
      transport: headerTransport,
      onSessionExpired: () => {
        showApiError(new Error('Session expired. Please sign in again.'));
      },
    });
  }
  return client;
}
