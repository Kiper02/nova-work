import { API_PREFIX, SESSION_COOKIE_NAME } from '@shared/constants/index';
import { cookies } from 'next/headers';

const backendUrl = process.env.BACKEND_URL ?? 'http://localhost:3001';

export async function hasActiveSession(): Promise<boolean> {
  const store = await cookies();
  const sessionCookie = store.get(SESSION_COOKIE_NAME);
  if (sessionCookie === undefined) {
    return false;
  }

  try {
    const response = await fetch(`${backendUrl}${API_PREFIX}/auth/me`, {
      headers: {
        accept: 'application/json',
        cookie: `${SESSION_COOKIE_NAME}=${sessionCookie.value}`,
      },
      cache: 'no-store',
    });
    return response.ok;
  } catch {
    return false;
  }
}
