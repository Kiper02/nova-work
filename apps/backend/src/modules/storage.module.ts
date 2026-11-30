import { Inject, Injectable, Module, type OnApplicationShutdown } from '@nestjs/common';
import { StorageService } from '../infrastructure/adapters/storage/storage.service.js';
import { LoggerService } from '../infrastructure/adapters/logging/logger.service.js';
import { InMemoryStoredFileRepository } from '../infrastructure/adapters/database/repositories/stored-file.repository.js';
import { StoredFileSubscriber } from '../infrastructure/adapters/database/subscribers/stored-file.subscriber.js';
import { StorageController } from '../presentation/http/controllers/storage.controller.js';
import {
  DISPATCHER,
  LOGGER,
  STORAGE,
  STORAGE_SERVICE,
  STORED_FILE_REPOSITORY,
  STORED_FILE_SUBSCRIBER,
} from './tokens.js';

@Injectable()
class StoredFileSubscriberLifecycle implements OnApplicationShutdown {
  constructor(@Inject(STORED_FILE_SUBSCRIBER) private readonly subscriber: StoredFileSubscriber) {}

  onApplicationShutdown(): void {
    this.subscriber.unregister();
  }
}

@Module({
  controllers: [StorageController],
  providers: [
    {
      provide: STORED_FILE_REPOSITORY,
      useFactory: () => new InMemoryStoredFileRepository(),
    },
    {
      provide: STORAGE_SERVICE,
      inject: [STORAGE, STORED_FILE_REPOSITORY],
      useFactory: (
        storage: ConstructorParameters<typeof StorageService>[0],
        repository: ConstructorParameters<typeof StorageService>[1],
      ) => new StorageService(storage, repository),
    },
    {
      provide: STORED_FILE_SUBSCRIBER,
      inject: [DISPATCHER, LOGGER],
      useFactory: (
        dispatcher: ConstructorParameters<typeof StoredFileSubscriber>[0],
        logger: ConstructorParameters<typeof StoredFileSubscriber>[1],
      ) => {
        const subscriber = new StoredFileSubscriber(dispatcher, logger as LoggerService);
        subscriber.register();
        return subscriber;
      },
    },
    StoredFileSubscriberLifecycle,
  ],
  exports: [STORAGE_SERVICE, STORED_FILE_REPOSITORY, STORED_FILE_SUBSCRIBER],
})
export class StorageModule {}
