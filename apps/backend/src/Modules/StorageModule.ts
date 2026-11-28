import type { AppContext } from './AppContext.js';
import type { StoragePort } from '../Core/Ports/StoragePort.js';
import { S3LikeStorageAdapter } from '../Infrastructure/Storage/S3StorageAdapter.js';
import { StorageService } from '../Infrastructure/Storage/StorageService.js';
import {
  InMemoryStoredFileRepository,
  type StoredFileRepository,
} from '../Infrastructure/Persistence/Repositories/StoredFileRepository.js';
import { StorageController } from '../Presentation/Http/Controllers/StorageController.js';
import { PrivateFileGuard } from '../Presentation/Http/Guards/PrivateFileGuard.js';
import { StoredFileSubscriber } from '../Infrastructure/Persistence/Subscribers/StoredFileSubscriber.js';

export interface StorageModuleOptions {
  readonly storage?: StoragePort;
  readonly repository?: StoredFileRepository;
  readonly controller?: StorageController;
}

export interface StorageModuleRegistration {
  readonly storage: StoragePort;
  readonly repository: StoredFileRepository;
  readonly service: StorageService;
  readonly controller: StorageController;
  readonly subscriber: StoredFileSubscriber;
}

export function registerStorageModule(
  context: AppContext,
  options: StorageModuleOptions = {},
): StorageModuleRegistration {
  const storage =
    options.storage ??
    new S3LikeStorageAdapter({
      endpoint: context.config.MINIO_ENDPOINT,
      publicBucket: context.config.MINIO_PUBLIC_BUCKET,
      privateBucket: context.config.MINIO_PRIVATE_BUCKET,
    });
  const repository = options.repository ?? new InMemoryStoredFileRepository();
  const service = new StorageService(storage, repository);
  const controller =
    options.controller ?? new StorageController(context, service, new PrivateFileGuard(context));
  controller.registerRoutes(context.routes);

  const subscriber = new StoredFileSubscriber(context.dispatcher, context.logger);
  subscriber.register();

  return { storage, repository, service, controller, subscriber };
}
