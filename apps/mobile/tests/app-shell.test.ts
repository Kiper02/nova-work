import { describe, expect, it } from 'vitest';
import { resolveInitialMobileRoute } from '../src/app/navigation.js';

describe('mobile app shell', () => {
  it('starts at login without a stored session', () => {
    expect(resolveInitialMobileRoute(null)).toBe('login');
  });

  it('starts at profile with a stored session', () => {
    expect(resolveInitialMobileRoute('session-id')).toBe('profile');
  });
});
