import { LoginResponseDtoSchema, UserDtoSchema } from '@shared/schemas/auth.js';
import type { UserDto } from '@shared/dto/auth.js';
import { HttpMapper } from './http.mapper.js';
import type { LoginRequest, RegisterRequest } from './auth.mapper.types.js';

export type { LoginRequest, RegisterRequest } from './auth.mapper.types.js';
import type { GetProfileCommand } from '../../core/use-cases/auth/get-profile.use-case.types.js';
import type { LoginCommand } from '../../core/use-cases/auth/login.use-case.types.js';
import type { LogoutCommand } from '../../core/use-cases/auth/logout.use-case.types.js';
import type { DeviceContext } from '../../core/domain/Session/value-objects/device-context.js';
import type { Session } from '../../core/domain/Session/entities/session.entity.js';
import type { JsonValue } from '../../core/domain/Shared/exceptions/error-code.js';
import { SessionHttpSupport } from '../http/session-http.support.js';

export class AuthMapper {
  static toRegisterInput(data: RegisterRequest): RegisterRequest {
    return {
      email: data.email,
      password: data.password,
      ...(data.locale === undefined ? {} : { locale: data.locale }),
    };
  }

  static toLoginInput(data: LoginRequest, device: DeviceContext): LoginCommand {
    return {
      input: {
        email: data.email,
        password: data.password,
        clientType: data.clientType,
      },
      device,
    };
  }

  static toProfileInput(session: Session): GetProfileCommand {
    return { userId: session.userId };
  }

  static toLogoutInput(session: Session): LogoutCommand {
    return { sessionId: session.sessionId };
  }

  static toResponse(user: UserDto): JsonValue {
    return HttpMapper.toJsonBody(UserDtoSchema.parse(user));
  }

  static toLoginResponse(user: UserDto, session: Session): JsonValue {
    const meta = { expiresAt: session.expiresAt, clientType: session.clientType };
    const body =
      session.clientType === 'MOBILE'
        ? LoginResponseDtoSchema.parse({
            user,
            session: { ...meta, id: session.sessionId },
          })
        : LoginResponseDtoSchema.parse({
            user,
            session: { ...meta, csrfToken: SessionHttpSupport.csrfTokenForSession(session) },
          });
    return HttpMapper.toJsonBody(body);
  }
}
