import { createHash, timingSafeEqual } from 'node:crypto';
import type { Response } from 'express';
import {
  CSRF_HEADER_NAME,
  SESSION_COOKIE_NAME,
  SESSION_HEADER_NAME,
} from '@shared/constants/index.js';
import { ApplicationError } from '../../core/domain/Shared/exceptions/application-error.js';
import type { Session } from '../../core/domain/Session/entities/session.entity.js';
import { SessionPolicyService } from '../../core/domain/Session/value-objects/session-policy.js';
import type { AppConfig } from '../../infrastructure/config/environment.schema.js';
import type { AppContext } from '../../modules/app-context.js';
import type { StoredFile } from '../../core/domain/Storage/entities/stored-file.entity.js';
import type { HttpRequestLike } from './request.js';
import { requestUrl } from './request.js';

export type SessionCookieConfig = Pick<
  AppConfig,
  'SESSION_COOKIE_NAME' | 'COOKIE_SECURE' | 'SESSION_TTL_SECONDS'
>;

export interface SessionCookieOptions {
  readonly name: string;
  readonly httpOnly: true;
  readonly secure: boolean;
  readonly sameSite: 'Strict';
  readonly path: '/';
  readonly maxAgeSeconds?: number;
}

export interface ExtractedSession {
  readonly sessionId: string | null;
  readonly clientType: 'WEB' | 'MOBILE';
  readonly csrfToken: string | null;
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export class SessionHttpSupport {
  static parseCookies(header: string | undefined): Record<string, string | undefined> {
    const cookies: Record<string, string | undefined> = {};
    if (header === undefined) return cookies;
    for (const segment of header.split(';')) {
      const separator = segment.indexOf('=');
      if (separator <= 0) continue;
      const key = segment.slice(0, separator).trim();
      cookies[key] = decodeURIComponent(segment.slice(separator + 1).trim());
    }
    return cookies;
  }

  static readHeader(headers: HttpRequestLike['headers'], name: string): string | null {
    const target = name.toLowerCase();
    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() !== target || typeof value !== 'string' || value.length === 0) continue;
      return value;
    }
    return null;
  }

  static extractSession(request: HttpRequestLike): ExtractedSession {
    const cookieHeader = SessionHttpSupport.readHeader(request.headers, 'cookie');
    const cookies = request.cookies ?? SessionHttpSupport.parseCookies(cookieHeader ?? undefined);
    const fromCookie = cookies[SESSION_COOKIE_NAME];
    if (fromCookie !== undefined && fromCookie.length > 0) {
      return { sessionId: fromCookie, clientType: 'WEB', csrfToken: SessionHttpSupport.readHeader(request.headers, CSRF_HEADER_NAME) };
    }
    const direct = SessionHttpSupport.readHeader(request.headers, SESSION_HEADER_NAME);
    const authorization = SessionHttpSupport.readHeader(request.headers, 'authorization');
    const bearer = authorization?.startsWith('Bearer ') === true ? authorization.slice('Bearer '.length).trim() : null;
    const fromHeader = direct ?? (bearer !== null && bearer.length > 0 ? bearer : null);
    return { sessionId: fromHeader, clientType: 'MOBILE', csrfToken: null };
  }

  static csrfTokenForSession(session: Session): string {
    return createHash('sha256').update(`csrf:${session.sessionId}`).digest('hex');
  }

  static isMutatingMethod(method: string): boolean {
    return MUTATING_METHODS.has(method.toUpperCase());
  }

  private static tokensMatch(supplied: string, expected: string): boolean {
    const left = Buffer.from(supplied);
    const right = Buffer.from(expected);
    return left.length === right.length && timingSafeEqual(left, right);
  }

  static assertCsrfAllowed(
    request: HttpRequestLike,
    session: Session,
    extracted: ExtractedSession = SessionHttpSupport.extractSession(request),
  ): void {
    if (extracted.clientType !== 'WEB' || !SessionHttpSupport.isMutatingMethod(request.method)) return;
    const supplied = extracted.csrfToken ?? SessionHttpSupport.readHeader(request.headers, CSRF_HEADER_NAME);
    if (supplied === null || !SessionHttpSupport.tokensMatch(supplied, SessionHttpSupport.csrfTokenForSession(session))) {
      throw new ApplicationError('AUTH.SESSION_EXPIRED', { reason: 'csrf' });
    }
  }

  static async requireSession(
    context: AppContext,
    request: HttpRequestLike,
    options: { readonly renew?: boolean | undefined; readonly cookieName?: string | undefined } = {},
  ): Promise<Session> {
    const extracted = SessionHttpSupport.extractSession(request);
    if (options.cookieName !== undefined && extracted.clientType === 'WEB') {
      const cookieHeader = SessionHttpSupport.readHeader(request.headers, 'cookie');
      const cookies = request.cookies ?? SessionHttpSupport.parseCookies(cookieHeader ?? undefined);
      const named = cookies[options.cookieName];
      if (named !== undefined && named.length > 0) {
        return SessionHttpSupport.resolveSession(context, request, { sessionId: named, clientType: 'WEB', csrfToken: extracted.csrfToken }, options.renew === true);
      }
    }
    if (extracted.sessionId === null) throw new ApplicationError('AUTH.SESSION_EXPIRED');
    return SessionHttpSupport.resolveSession(context, request, extracted, options.renew === true);
  }

  private static async resolveSession(
    context: AppContext,
    request: HttpRequestLike,
    extracted: ExtractedSession,
    renew: boolean,
  ): Promise<Session> {
    const session = await context.sessionStore.findById(extracted.sessionId ?? '');
    if (session === null || !new SessionPolicyService().isActive(session)) {
      throw new ApplicationError('AUTH.SESSION_EXPIRED');
    }
    SessionHttpSupport.assertCsrfAllowed(request, session, extracted);
    if (!renew) return session;
    const expiresAt = new Date(Date.now() + context.config.SESSION_TTL_SECONDS * 1000).toISOString();
    const touched = await context.sessionStore.touch(session.sessionId, expiresAt);
    if (touched === null) throw new ApplicationError('AUTH.SESSION_EXPIRED');
    return touched;
  }

  static async renewSessionActivity(context: AppContext, request: HttpRequestLike): Promise<Session> {
    return SessionHttpSupport.requireSession(context, request, { renew: true });
  }

  static async requireFileAccess(context: AppContext, request: HttpRequestLike, file: StoredFile): Promise<Session | null> {
    if (file.visibility === 'PUBLIC') return null;
    const session = await SessionHttpSupport.requireSession(context, request);
    if (session.userId !== file.ownerId) {
      throw new ApplicationError('AUTH.FORBIDDEN', { ownerId: file.ownerId, objectKey: file.objectKey });
    }
    return session;
  }

  static sessionCookieOptions(config: SessionCookieConfig): SessionCookieOptions {
    return { name: config.SESSION_COOKIE_NAME, httpOnly: true, secure: config.COOKIE_SECURE, sameSite: 'Strict', path: '/', maxAgeSeconds: config.SESSION_TTL_SECONDS };
  }

  static serializeSessionCookie(options: SessionCookieOptions, value: string): string {
    const parts = [`${options.name}=${encodeURIComponent(value)}`, 'HttpOnly', `Path=${options.path}`, `SameSite=${options.sameSite}`];
    if (options.secure) parts.push('Secure');
    if (options.maxAgeSeconds !== undefined) parts.push(`Max-Age=${options.maxAgeSeconds}`);
    return parts.join('; ');
  }

  static serializeClearedSessionCookie(options: SessionCookieOptions): string {
    const parts = [`${options.name}=`, 'HttpOnly', `Path=${options.path}`, `SameSite=${options.sameSite}`, 'Max-Age=0'];
    if (options.secure) parts.push('Secure');
    return parts.join('; ');
  }

  static setSessionCookie(response: Response, config: SessionCookieConfig, sessionId: string): void {
    response.setHeader('Set-Cookie', SessionHttpSupport.serializeSessionCookie(SessionHttpSupport.sessionCookieOptions(config), sessionId));
  }

  static clearSessionCookie(response: Response, config: SessionCookieConfig): void {
    response.setHeader('Set-Cookie', SessionHttpSupport.serializeClearedSessionCookie(SessionHttpSupport.sessionCookieOptions(config)));
  }

  static requestPath(request: HttpRequestLike): string {
    return requestUrl(request).split('?')[0] ?? '/';
  }
}
