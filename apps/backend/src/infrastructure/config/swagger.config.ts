import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from '@nestjs/swagger';
import { SESSION_COOKIE_NAME } from '@shared/constants/index.js';
import {
  ApiErrorContextDto,
  ApiErrorResponseDto,
  HealthResponseDto,
  LoginRequestDto,
  LoginResponseDto,
  LoginSessionDto,
  RegisterRequestDto,
  UserDto,
  ChangeLocaleRequestDto,
  ChangeLocaleResponseDto,
  PublicSessionDto,
  PublicSessionPaginatedResponseDto,
  PaginationMetaDto,
  OAuthCallbackResponseDto,
  OAuthCallbackSessionDto,
  OAuthStartResponseDto,
  BeneficiaryDto,
  BeneficiaryPaginatedResponseDto,
  CreateDealRequestDto,
  CreateDealSplitDto,
  DealDto,
  DealSplitDto,
  IndividualBeneficiaryRequestDto,
  IndividualRequisitesDto,
  LegalEntityBeneficiaryRequestDto,
  LegalEntityRequisitesDto,
  RequisiteSummaryDto,
  SelfEmployedBeneficiaryRequestDto,
  SelfEmployedRequisitesDto,
  SoleProprietorBeneficiaryRequestDto,
  SoleProprietorRequisitesDto,
  SplitDealRequestDto,
  StoredFileContentDto,
  StoredFileDto,
  UploadFileRequestDto,
} from '../../presentation/http/dto/index.js';

const MODELS = [
  ApiErrorContextDto,
  ApiErrorResponseDto,
  HealthResponseDto,
  LoginRequestDto,
  LoginResponseDto,
  LoginSessionDto,
  RegisterRequestDto,
  UserDto,
  ChangeLocaleRequestDto,
  ChangeLocaleResponseDto,
  PublicSessionDto,
  PublicSessionPaginatedResponseDto,
  PaginationMetaDto,
  OAuthCallbackResponseDto,
  OAuthCallbackSessionDto,
  OAuthStartResponseDto,
  BeneficiaryDto,
  BeneficiaryPaginatedResponseDto,
  CreateDealRequestDto,
  CreateDealSplitDto,
  DealDto,
  DealSplitDto,
  IndividualBeneficiaryRequestDto,
  IndividualRequisitesDto,
  LegalEntityBeneficiaryRequestDto,
  LegalEntityRequisitesDto,
  RequisiteSummaryDto,
  SelfEmployedBeneficiaryRequestDto,
  SelfEmployedRequisitesDto,
  SoleProprietorBeneficiaryRequestDto,
  SoleProprietorRequisitesDto,
  SplitDealRequestDto,
  StoredFileContentDto,
  StoredFileDto,
  UploadFileRequestDto,
];

export function createSwaggerDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Nova Work API')
    .setDescription('HTTP API for Nova Work: auth, sessions, users, OAuth, payments, storage')
    .setVersion('1.0')
    .addTag('Health', 'Liveness endpoint')
    .addTag('Auth', 'Registration, login, profile, logout')
    .addTag('Users', 'User preferences')
    .addTag('Sessions', 'Session management')
    .addTag('OAuth', 'OAuth authorization flows')
    .addTag('Payments', 'Beneficiaries and payment deals')
    .addTag('Storage', 'S3-compatible file storage')
    .addCookieAuth(
      SESSION_COOKIE_NAME,
      { type: 'apiKey', in: 'cookie', description: 'WEB session cookie' },
      'session-cookie',
    )
    .addApiKey(
      {
        type: 'apiKey',
        in: 'header',
        name: 'x-session-id',
        description: 'MOBILE session id',
      },
      'session-header',
    )
    .addBearerAuth(undefined, 'bearer')
    .build();

  return SwaggerModule.createDocument(app, config, { extraModels: MODELS });
}
