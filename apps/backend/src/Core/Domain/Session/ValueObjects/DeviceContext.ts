export type ClientType = 'WEB' | 'MOBILE';

export type SessionLocale = 'EN' | 'RU';

export interface DeviceContext {
  readonly ip: string;
  readonly userAgent: string;
  readonly clientType: ClientType;
  readonly locale: SessionLocale;
}

export function isClientType(value: unknown): value is ClientType {
  return value === 'WEB' || value === 'MOBILE';
}

export function createDeviceContext(input: DeviceContext): DeviceContext {
  return {
    ip: input.ip,
    userAgent: input.userAgent,
    clientType: input.clientType,
    locale: input.locale,
  };
}
