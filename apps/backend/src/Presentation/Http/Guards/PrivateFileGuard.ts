import { ApplicationError } from '../../../Core/Domain/Shared/Exceptions/ApplicationError.js';
import type { AppContext } from '../../../Modules/AppContext.js';
import type { HttpRequestLike } from '../RouteRegistry.js';
import type { Session } from '../../../Core/Domain/Session/Entities/Session.js';
import { requireSession } from './SessionGuard.js';
import type { StoredFile } from '../../../Core/Domain/Shared/Entities/StoredFile.js';

export class PrivateFileGuard {
  constructor(private readonly context: AppContext) {}

  async requireAccess(request: HttpRequestLike, file: StoredFile): Promise<Session | null> {
    if (file.visibility === 'PUBLIC') {
      return null;
    }
    const session = await requireSession(this.context, request);
    if (session.userId !== file.ownerId) {
      throw new ApplicationError('AUTH.FORBIDDEN', {
        ownerId: file.ownerId,
        objectKey: file.objectKey,
      });
    }
    return session;
  }
}
