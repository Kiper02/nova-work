import type { IUnitOfWork } from '../../Ports/UnitOfWorkPort.js';
import type { SessionStorePort } from '../../Ports/SessionStorePort.js';

export class LogoutUseCase {
  constructor(
    private readonly sessionStore: SessionStorePort,
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(sessionId: string): Promise<void> {
    await this.unitOfWork.run(async () => {
      await this.sessionStore.revoke(sessionId);
    });
  }
}
