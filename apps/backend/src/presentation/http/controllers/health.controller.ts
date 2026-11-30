import { Controller, Get, HttpCode } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponseDto } from '../dto/common/api-error-response.dto.js';
import { HealthResponseDto } from '../dto/common/health-response.dto.js';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get()
  @HttpCode(200)
  @ApiOperation({ operationId: 'health.check', summary: 'Health check' })
  @ApiResponse({ status: 200, description: 'Service is healthy', type: HealthResponseDto })
  @ApiResponse({ status: 500, description: 'Unexpected server error', type: ApiErrorResponseDto })
  check(): HealthResponseDto {
    return { status: 'ok', uptimeSeconds: process.uptime() };
  }
}
