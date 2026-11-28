import type { AppContext } from '../../../Modules/AppContext.js';
import { ApplicationError } from '../../../Core/Domain/Shared/Exceptions/ApplicationError.js';
import type { RouteHandler } from '../RouteRegistry.js';
import { ChangeLocaleRequestSchema } from '@shared/schemas/locale.js';
import { requireSession } from '../Guards/SessionGuard.js';
import { ChangeLocaleUseCase } from '../../../Core/UseCases/User/ChangeLocaleUseCase.js';

export interface UsersControllerDeps {
  readonly context: AppContext;
  readonly changeLocale: ChangeLocaleUseCase;
}

export const USERS_LOCALE_PATH = '/api/v1/users/me/locale';

export class UsersController {
  constructor(private readonly deps: UsersControllerDeps) {}

  readonly changeProfileLocale: RouteHandler = async (request) => {
    const session = await requireSession(this.deps.context, request);
    const parsed = ChangeLocaleRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      throw new ApplicationError('SYSTEM.VALIDATION_FAILED', {
        field: firstIssue === undefined ? 'locale' : String(firstIssue.path[0] ?? 'locale'),
      });
    }
    const correlationHeader = request.headers['x-correlation-id'];
    const result = await this.deps.changeLocale.execute({
      userId: session.userId,
      locale: parsed.data.locale,
      ...(typeof correlationHeader === 'string' ? { correlationId: correlationHeader } : {}),
    });
    return {
      status: 200,
      body: {
        id: result.userId,
        locale: result.locale,
        updatedAt: result.updatedAt,
      },
    };
  };
}
