import type { AppContext } from '../../../Modules/AppContext.js';
import { ApplicationError } from '../../../Core/Domain/Shared/Exceptions/ApplicationError.js';
import { isJsonValue, type JsonValue } from '../../../Core/Domain/Shared/Enums/ErrorCode.js';
import type { RouteHandler } from '../RouteRegistry.js';
import {
  LoginRequestSchema,
  LoginResponseDtoSchema,
  RegisterRequestSchema,
  UserDtoSchema,
} from '@shared/schemas/auth.js';
import { GetProfileUseCase } from '../../../Core/UseCases/Auth/GetProfileUseCase.js';
import { LoginUseCase } from '../../../Core/UseCases/Auth/LoginUseCase.js';
import { LogoutUseCase } from '../../../Core/UseCases/Auth/LogoutUseCase.js';
import { RegisterUserUseCase } from '../../../Core/UseCases/Auth/RegisterUserUseCase.js';
import { readHeader } from '../Guards/HeaderSessionExtractor.js';
import { createDeviceContext } from '../../../Core/Domain/Session/ValueObjects/DeviceContext.js';
import {
  serializeClearedSessionCookie,
  serializeSessionCookie,
  sessionCookieOptions,
} from '../Guards/CookieOptions.js';
import { csrfTokenForSession } from '../Guards/CsrfGuard.js';
import { requireSession } from '../Guards/SessionGuard.js';
import { getRequestSession } from '../Interceptors/SessionActivityInterceptor.js';

export interface AuthControllerDeps {
  readonly context: AppContext;
  readonly registerUser: RegisterUserUseCase;
  readonly login: LoginUseCase;
  readonly getProfile: GetProfileUseCase;
  readonly logout: LogoutUseCase;
}

function asJson(value: unknown): JsonValue {
  if (!isJsonValue(value)) {
    throw new ApplicationError('SYSTEM.UNEXPECTED');
  }
  return value;
}

function firstField(error: {
  readonly issues: readonly { readonly path: readonly (string | number)[] }[];
}): string {
  const path = error.issues[0]?.path;
  return path === undefined || path.length === 0 ? 'request' : String(path[0]);
}

export class AuthController {
  constructor(private readonly deps: AuthControllerDeps) {}

  readonly register: RouteHandler = async (request) => {
    const parsed = RegisterRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ApplicationError('AUTH.REGISTRATION_REJECTED', {
        field: firstField(parsed.error),
      });
    }
    const user = await this.deps.registerUser.execute(parsed.data);
    return { status: 201, body: asJson(UserDtoSchema.parse(user)) };
  };

  readonly login: RouteHandler = async (request) => {
    const parsed = LoginRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ApplicationError('AUTH.INVALID_CREDENTIALS');
    }
    const device = createDeviceContext({
      ip:
        readHeader(request.headers, 'x-forwarded-for')?.split(',')[0]?.trim() ??
        readHeader(request.headers, 'x-real-ip') ??
        'unknown',
      userAgent: readHeader(request.headers, 'user-agent') ?? 'unknown',
      clientType: parsed.data.clientType,
      locale: this.deps.context.localization.resolveLocale(
        readHeader(request.headers, 'accept-language') ?? undefined,
      ),
    });
    const { user, session } = await this.deps.login.execute(parsed.data, device);
    const meta = { expiresAt: session.expiresAt, clientType: session.clientType };

    if (session.clientType === 'MOBILE') {
      const body = LoginResponseDtoSchema.parse({
        user,
        session: { ...meta, id: session.sessionId },
      });
      return { status: 200, body: asJson(body) };
    }

    const body = LoginResponseDtoSchema.parse({
      user,
      session: { ...meta, csrfToken: csrfTokenForSession(session) },
    });
    const cookie = serializeSessionCookie(
      sessionCookieOptions(this.deps.context.config),
      session.sessionId,
    );
    return { status: 200, body: asJson(body), headers: { 'set-cookie': cookie } };
  };

  readonly me: RouteHandler = async (request) => {
    const session =
      getRequestSession(request) ?? (await requireSession(this.deps.context, request));
    const user = await this.deps.getProfile.execute(session.userId);
    return { status: 200, body: asJson(UserDtoSchema.parse(user)) };
  };

  readonly logout: RouteHandler = async (request) => {
    const session =
      getRequestSession(request) ?? (await requireSession(this.deps.context, request));
    await this.deps.logout.execute(session.sessionId);
    const options = sessionCookieOptions(this.deps.context.config);
    return {
      status: 204,
      body: null,
      headers: { 'set-cookie': serializeClearedSessionCookie(options) },
    };
  };
}
