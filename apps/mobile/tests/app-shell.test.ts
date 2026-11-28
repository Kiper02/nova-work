import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

describe('mobile app shell', () => {
  it('renders the initial sessions screen', () => {
    expect(createApp()).toContain('Active sessions');
  });
});
