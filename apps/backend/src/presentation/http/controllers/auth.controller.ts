import type { Response } from 'express';
import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res } from '@nestjs/common';
import {
  ApiBody,
  ApiCookieAuth,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { LoginRequestSchema, RegisterRequestSchema } from '@shared/schemas/auth.js';
import { ApplicationError } from '../../../core/domain/Shared/exceptions/application-error.js';
import type { JsonValue } from '../../../core/domain/Shared/exceptions/error-code.js';
import { createDeviceContext } from '../../../core/domain/Session/value-objects/device-context.js';
import { GetProfileUseCase } from '../../../core/use-cases/auth/get-profile.use-case.js';
import { LoginUseCase } from '../../../core/use-cases/auth/login.use-case.js';
import { LogoutUseCase } from '../../../core/use-cases/auth/logout.use-case.js';
import { RegisterUserUseCase } from '../../../core/use-cases/auth/register.use-case.js';
import type { AppContext } from '../../../modules/app-context.js';
import { APP_CONTEXT } from '../../../modules/tokens.js';
import { ApiErrorResponses } from '../decorators/api-error-responses.js';
import { LoginRequestDto } from '../dto/auth/login-request.dto.js';
import { LoginResponseDto } from '../dto/auth/login-response.dto.js';
import { RegisterRequestDto } from '../dto/auth/register-request.dto.js';
import { UserDto } from '../dto/auth/user.dto.js';
import { AuthMapper } from '../../mappers/auth.mapper.js';
import type { HttpRequestLike } from '../request.js';
import { SessionHttpSupport } from '../session-http.support.js';

function firstField(error: {
  readonly issues: readonly { readonly path: readonly (string | number)[] }[];
}): string {
  const path = error.issues[0]?.path;
  return path === undefined || path.length === 0 ? 'request' : String(path[0]);
}

@ApiTags('Auth')
@Controller('api/v1/auth')
export class AuthController {
  constructor(
    @Inject(APP_CONTEXT) private readonly context: AppContext,
    @Inject(RegisterUserUseCase) private readonly registerUser: RegisterUserUseCase,
    @Inject(LoginUseCase) private readonly loginUseCase: LoginUseCase,
    @Inject(GetProfileUseCase) private readonly getProfile: GetProfileUseCase,
    @Inject(LogoutUseCase) private readonly logoutUseCase: LogoutUseCase,
  ) {}

  @Post('register')
  @HttpCode(201)
  @ApiOperation({
    operationId: 'auth.register',
    summary: 'Register a new user',
    description: 'Creates a user account from email, password and optional locale.',
  })
  @ApiBody({ type: RegisterRequestDto })
  @ApiResponse({ status: 201, description: 'User registered', type: UserDto })
  @ApiErrorResponses([400, 422, 500, 503])
  async register(@Body() body: unknown): Promise<JsonValue> {
    const parsed = RegisterRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApplicationError('AUTH.REGISTRATION_REJECTED', {
        field: firstField(parsed.error),
      });
    }
    const user = await this.registerUser.execute(AuthMapper.toRegisterInput(parsed.data));
    return AuthMapper.toResponse(user);
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'auth.login',
    summary: 'Authenticate with email and password',
    description: 'Returns a WEB session cookie or MOBILE session id depending on clientType.',
  })
  @ApiBody({ type: LoginRequestDto })
  @ApiResponse({
    status: 200,
    description: 'Authenticated',
    type: LoginResponseDto,
    headers: {
      'set-cookie': { description: 'Session cookie for WEB clients', schema: { type: 'string' } },
    },
  })
  @ApiErrorResponses([400, 401, 422, 500, 503])
  async login(
    @Body() body: unknown,
    @Req() request: HttpRequestLike,
    @Res({ passthrough: true }) response: Response,
  ): Promise<JsonValue> {
    const parsed = LoginRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApplicationError('AUTH.INVALID_CREDENTIALS');
    }
    const device = createDeviceContext({
      ip:
        SessionHttpSupport.readHeader(request.headers, 'x-forwarded-for')?.split(',')[0]?.trim() ??
        SessionHttpSupport.readHeader(request.headers, 'x-real-ip') ??
        'unknown',
      userAgent: SessionHttpSupport.readHeader(request.headers, 'user-agent') ?? 'unknown',
      clientType: parsed.data.clientType,
      locale: this.context.localization.resolveLocale(
        SessionHttpSupport.readHeader(request.headers, 'accept-language') ?? undefined,
      ),
    });
    const { user, session } = await this.loginUseCase.execute(
      AuthMapper.toLoginInput(parsed.data, device),
    );
    const result = AuthMapper.toLoginResponse(user, session);
    if (session.clientType === 'WEB') {
      SessionHttpSupport.setSessionCookie(response, this.context.config, session.sessionId);
    }
    return result;
  }

  @Get('me')
  @HttpCode(200)
  @ApiCookieAuth('session-cookie')
  @ApiOperation({ operationId: 'auth.me', summary: 'Get current authenticated user' })
  @ApiResponse({ status: 200, description: 'Current user', type: UserDto })
  @ApiErrorResponses([401, 403, 500])
  async me(@Req() request: HttpRequestLike): Promise<JsonValue> {
    const session = await SessionHttpSupport.renewSessionActivity(this.context, request);
    const user = await this.getProfile.execute(AuthMapper.toProfileInput(session));
    return AuthMapper.toResponse(user);
  }

  @Post('logout')
  @HttpCode(204)
  @ApiCookieAuth('session-cookie')
  @ApiOperation({ operationId: 'auth.logout', summary: 'Revoke current session' })
  @ApiHeader({
    name: 'x-csrf-token',
    required: true,
    description: 'CSRF token returned by login/callback for WEB sessions',
  })
  @ApiResponse({ status: 204, description: 'Session revoked' })
  @ApiErrorResponses([401, 403, 500])
  async logout(@Req() request: HttpRequestLike, @Res() response: Response): Promise<void> {
    const session = await SessionHttpSupport.renewSessionActivity(this.context, request);
    await this.logoutUseCase.execute(AuthMapper.toLogoutInput(session));
    SessionHttpSupport.clearSessionCookie(response, this.context.config);
    response.status(204).send();
  }
}
