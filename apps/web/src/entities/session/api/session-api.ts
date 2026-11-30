import type { IHttpClient } from '@shared/contracts/http-client.port';
import type { PublicSessionDto } from '@shared/dto/session';
import { PublicSessionListDtoSchema } from '@shared/schemas/session';
import { getWebHttpClient } from '../../../shared/api/client';

export class SessionApi {
  constructor(private readonly http: IHttpClient) {}

  async list(): Promise<readonly PublicSessionDto[]> {
    return PublicSessionListDtoSchema.parse(await this.http.get('/auth/sessions'));
  }

  async revoke(sessionId: string): Promise<void> {
    await this.http.delete(`/auth/sessions/${encodeURIComponent(sessionId)}`);
  }
}

export const sessionApi = new SessionApi(getWebHttpClient());
