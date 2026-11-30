import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import type { SessionStorePort } from '../../ports/session-store.port.js';
import type { LogoutCommand } from './logout.use-case.types.js';

export type { LogoutCommand } from './logout.use-case.types.js';

export class LogoutUseCase {
  constructor(
    private readonly sessionStore: SessionStorePort,
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(command: LogoutCommand): Promise<void> {
    await this.unitOfWork.run(async () => {
      await this.sessionStore.revoke(command.sessionId);
    });
  }
}
