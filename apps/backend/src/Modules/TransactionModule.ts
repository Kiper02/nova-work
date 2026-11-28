import { PostCommitDispatcher } from '../Infrastructure/Persistence/PostCommitDispatcher.js';
import type { DomainEventHandler } from '../Core/Ports/EventDispatcherPort.js';
import { TypeOrmLikeUnitOfWorkAdapter } from '../Infrastructure/Persistence/UnitOfWork/TypeOrmUnitOfWork.js';
import type { IUnitOfWork } from '../Core/Ports/UnitOfWorkPort.js';

export class TransactionModule {
  readonly dispatcher: PostCommitDispatcher;
  readonly unitOfWork: IUnitOfWork;
  readonly adapter: TypeOrmLikeUnitOfWorkAdapter;

  constructor(dispatcher: PostCommitDispatcher = new PostCommitDispatcher()) {
    this.dispatcher = dispatcher;
    this.adapter = new TypeOrmLikeUnitOfWorkAdapter(dispatcher);
    this.unitOfWork = this.adapter;
  }

  on(eventType: string, handler: DomainEventHandler): () => void {
    return this.dispatcher.subscribe((event) => {
      if (event.eventType === eventType) {
        handler(event);
      }
    });
  }
}
