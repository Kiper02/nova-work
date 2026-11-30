import { Body, Controller, HttpCode, Inject, Patch, Req } from '@nestjs/common';
import {
  ApiBody,
  ApiCookieAuth,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ChangeLocaleRequestSchema } from '@shared/schemas/locale.js';
import { ApplicationError } from '../../../core/domain/Shared/exceptions/application-error.js';
import type { JsonValue } from '../../../core/domain/Shared/exceptions/error-code.js';
import { ChangeLocaleUseCase } from '../../../core/use-cases/user/change-locale.use-case.js';
import type { AppContext } from '../../../modules/app-context.js';
import { APP_CONTEXT } from '../../../modules/tokens.js';
import { ApiErrorResponses } from '../decorators/api-error-responses.js';
import { ChangeLocaleRequestDto } from '../dto/user/change-locale-request.dto.js';
import { ChangeLocaleResponseDto } from '../dto/user/change-locale-response.dto.js';
import { UserMapper } from '../../mappers/user.mapper.js';
import type { HttpRequestLike } from '../request.js';
import { SessionHttpSupport } from '../session-http.support.js';

export const USERS_LOCALE_PATH = '/api/v1/users/me/locale';

@ApiTags('Users')
@Controller('api/v1/users/me')
export class UsersController {
  constructor(
    @Inject(APP_CONTEXT) private readonly context: AppContext,
    @Inject(ChangeLocaleUseCase) private readonly changeLocale: ChangeLocaleUseCase,
  ) {}

  @Patch('locale')
  @HttpCode(200)
  @ApiCookieAuth('session-cookie')
  @ApiOperation({
    operationId: 'users.changeLocale',
    summary: 'Change current user locale',
  })
  @ApiHeader({
    name: 'x-csrf-token',
    required: true,
    description: 'CSRF token returned by login/callback for WEB sessions',
  })
  @ApiBody({ type: ChangeLocaleRequestDto })
  @ApiResponse({ status: 200, description: 'Locale changed', type: ChangeLocaleResponseDto })
  @ApiErrorResponses([401, 403, 422, 500])
  async changeProfileLocale(
    @Body() body: unknown,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const parsed = ChangeLocaleRequestSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: firstIssue === undefined ? 'locale' : String(firstIssue.path[0] ?? 'locale'),
      });
    }
    const correlationHeader = request.headers['x-correlation-id'];
    const result = await this.changeLocale.execute(
      UserMapper.toChangeLocaleInput(
        session.userId,
        parsed.data,
        typeof correlationHeader === 'string' ? correlationHeader : undefined,
      ),
    );
    return UserMapper.toResponse(result);
  }
}
