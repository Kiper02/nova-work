import type { OperationObject, PathItemObject, ResponseObject } from '@nestjs/swagger';
import { describe, expect, it } from 'vitest';
import { createTestApp } from '../support/test-app.factory.js';

const expectedPaths = [
  '/api/v1/agreements/mine',
  '/api/v1/agreements/{agreementId}',
  '/api/v1/agreements/{agreementId}/cancel',
  '/api/v1/agreements/{agreementId}/completion',
  '/api/v1/agreements/{agreementId}/completion/accept',
  '/api/v1/agreements/{agreementId}/confirm',
  '/api/v1/agreements/{agreementId}/reject',
  '/api/v1/auth/login',
  '/api/v1/auth/logout',
  '/api/v1/auth/me',
  '/api/v1/auth/oauth/{provider}/callback',
  '/api/v1/auth/oauth/{provider}/start',
  '/api/v1/auth/register',
  '/api/v1/auth/sessions',
  '/api/v1/auth/sessions/{id}',
  '/api/v1/conversations/agreements/{agreementId}/messages',
  '/api/v1/conversations/tasks/{taskId}/messages',
  '/api/v1/payments/beneficiaries',
  '/api/v1/payments/deals',
  '/api/v1/payments/deals/{dealId}',
  '/api/v1/payments/deals/{dealId}/hold',
  '/api/v1/payments/deals/{dealId}/payout',
  '/api/v1/payments/deals/{dealId}/split',
  '/api/v1/responses/mine',
  '/api/v1/responses/{responseId}',
  '/api/v1/responses/{responseId}/accept',
  '/api/v1/responses/{responseId}/reject',
  '/api/v1/responses/{responseId}/withdraw',
  '/api/v1/storage/files',
  '/api/v1/storage/files/{objectKey}',
  '/api/v1/tasks',
  '/api/v1/tasks/mine',
  '/api/v1/tasks/{taskId}',
  '/api/v1/tasks/{taskId}/cancel',
  '/api/v1/tasks/{taskId}/close',
  '/api/v1/tasks/{taskId}/publish',
  '/api/v1/tasks/{taskId}/responses',
  '/api/v1/users/me/locale',
  '/health',
];

const expectedSchemas = [
  'ApiErrorResponseDto',
  'HealthResponseDto',
  'RegisterRequestDto',
  'LoginRequestDto',
  'LoginResponseDto',
  'UserDto',
  'ChangeLocaleRequestDto',
  'ChangeLocaleResponseDto',
  'PublicSessionDto',
  'PaginationMetaDto',
  'PublicSessionPaginatedResponseDto',
  'OAuthStartResponseDto',
  'OAuthCallbackResponseDto',
  'BeneficiaryDto',
  'BeneficiaryPaginatedResponseDto',
  'CreateDealRequestDto',
  'SplitDealRequestDto',
  'DealDto',
  'UploadFileRequestDto',
  'StoredFileDto',
  'StoredFileContentDto',
  'CreateTaskDto',
  'UpdateTaskDto',
  'TaskResponseDto',
  'TaskDetailResponseDto',
  'TaskPaginatedResponseDto',
  'SubmitTaskResponseDto',
  'UpdateTaskResponseDto',
  'TaskResponseResponseDto',
  'TaskResponsePaginatedResponseDto',
  'RejectAgreementDto',
  'CancelAgreementDto',
  'StatusEventResponseDto',
  'AgreementResponseDto',
  'AgreementPaginatedResponseDto',
  'PostMessageDto',
  'ConversationMessageResponseDto',
  'ConversationMessagePaginatedResponseDto',
];

const publicOperationIds = new Set([
  'health.check',
  'auth.register',
  'auth.login',
  'oauth.start',
  'oauth.callback',
]);

const methods = ['get', 'post', 'patch', 'delete'] as const;

function operationsOf(item: PathItemObject): OperationObject[] {
  return methods.flatMap((method) => {
    const operation = item[method];
    return operation === undefined ? [] : [operation];
  });
}

function responseSchema(response: ResponseObject): unknown {
  return response.content?.['application/json']?.schema;
}

describe('Swagger document', () => {
  it('documents all routes, DTO schemas, errors and security schemes', async () => {
    const app = await createTestApp();
    try {
      const response = await fetch(`${app.baseUrl}/docs-json`);
      expect(response.status).toBe(200);
      const document = (await response.json()) as {
        info: { title: string };
        paths: Record<string, PathItemObject>;
        components?: {
          schemas?: Record<string, unknown>;
          securitySchemes?: Record<string, Record<string, unknown>>;
        };
      };

      expect(document.info.title).toBe('Nova Work API');
      expect(Object.keys(document.paths).sort()).toEqual(expectedPaths.sort());
      expect(Object.keys(document.components?.securitySchemes ?? {}).sort()).toEqual([
        'bearer',
        'session-cookie',
        'session-header',
      ]);
      expect(document.components?.securitySchemes?.['session-cookie']).toMatchObject({
        type: 'apiKey',
        in: 'cookie',
        name: app.config.SESSION_COOKIE_NAME,
      });

      for (const schemaName of expectedSchemas) {
        expect(document.components?.schemas?.[schemaName]).toBeDefined();
      }

      const paginatedOperations = [
        {
          path: '/api/v1/auth/sessions',
          method: 'get',
          schema: 'PublicSessionPaginatedResponseDto',
        },
        {
          path: '/api/v1/payments/beneficiaries',
          method: 'get',
          schema: 'BeneficiaryPaginatedResponseDto',
        },
        {
          path: '/api/v1/tasks',
          method: 'get',
          schema: 'TaskPaginatedResponseDto',
        },
        {
          path: '/api/v1/tasks/mine',
          method: 'get',
          schema: 'TaskPaginatedResponseDto',
        },
        {
          path: '/api/v1/tasks/{taskId}/responses',
          method: 'get',
          schema: 'TaskResponsePaginatedResponseDto',
        },
        {
          path: '/api/v1/responses/mine',
          method: 'get',
          schema: 'TaskResponsePaginatedResponseDto',
        },
        {
          path: '/api/v1/agreements/mine',
          method: 'get',
          schema: 'AgreementPaginatedResponseDto',
        },
        {
          path: '/api/v1/conversations/tasks/{taskId}/messages',
          method: 'get',
          schema: 'ConversationMessagePaginatedResponseDto',
        },
        {
          path: '/api/v1/conversations/agreements/{agreementId}/messages',
          method: 'get',
          schema: 'ConversationMessagePaginatedResponseDto',
        },
      ] as const;
      for (const { path, method, schema } of paginatedOperations) {
        const operation = document.paths[path]?.[method];
        expect(operation?.parameters).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ name: 'page', in: 'query' }),
            expect.objectContaining({ name: 'limit', in: 'query' }),
          ]),
        );
        const ok = operation?.responses['200'];
        expect(responseSchema(ok as ResponseObject)).toMatchObject({
          $ref: `#/components/schemas/${schema}`,
        });
      }

      for (const item of Object.values(document.paths)) {
        for (const operation of operationsOf(item)) {
          expect(operation.operationId).toBeTruthy();
          expect(operation.tags?.length).toBeGreaterThan(0);

          const statusCodes = Object.keys(operation.responses);
          expect(statusCodes.some((code) => /^[23]/.test(code))).toBe(true);
          expect(statusCodes.some((code) => /^[45]/.test(code))).toBe(true);

          for (const [code, entry] of Object.entries(operation.responses)) {
            if (/^[45]/.test(code)) {
              expect(responseSchema(entry as ResponseObject)).toMatchObject({
                $ref: '#/components/schemas/ApiErrorResponseDto',
              });
            }
          }

          if (!publicOperationIds.has(operation.operationId ?? '')) {
            expect(operation.security?.length).toBeGreaterThan(0);
          }
        }
      }
    } finally {
      await app.close();
    }
  });
});
