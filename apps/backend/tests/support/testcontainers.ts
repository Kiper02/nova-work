import { randomUUID } from 'node:crypto';

export interface ContainerHandle {
  readonly id: string;
  readonly image: string;
  readonly connectionUrl: string;
  stop(): Promise<void>;
}

export interface ContainerOptions {
  readonly image: string;
  readonly connectionUrl: string;
  readonly environment?: Readonly<Record<string, string>>;
}

export class TestContainerStub {
  readonly image: string;
  readonly connectionUrl: string;
  readonly environment: Readonly<Record<string, string>>;

  constructor(options: ContainerOptions) {
    this.image = options.image;
    this.connectionUrl = options.connectionUrl;
    this.environment = options.environment ?? {};
  }

  async start(): Promise<ContainerHandle> {
    const id = randomUUID();
    return {
      id,
      image: this.image,
      connectionUrl: this.connectionUrl,
      stop: () => Promise.resolve(),
    };
  }
}

export class PostgresContainer extends TestContainerStub {
  constructor() {
    super({
      image: 'postgres:16-alpine',
      connectionUrl: 'postgresql://nova:change-me-local-only@localhost:5432/nova',
    });
  }
}

export class RedisContainer extends TestContainerStub {
  constructor() {
    super({ image: 'redis:7-alpine', connectionUrl: 'redis://localhost:6379' });
  }
}

export class MinioContainer extends TestContainerStub {
  constructor() {
    super({
      image: 'minio/minio:latest',
      connectionUrl: 'http://localhost:9000',
      environment: {
        MINIO_PUBLIC_BUCKET: 'nova-public',
        MINIO_PRIVATE_BUCKET: 'nova-private',
      },
    });
  }
}
