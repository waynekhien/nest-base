import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { ERROR_RESPONSE } from '../../common/constant/error-response.constant.js';
import { ServerException } from '../../common/exception/server.exception.js';
import type { EnvConfig } from '../../config/env.validation.js';
import { HealthResponseDto } from './dto/health-response.dto.js';

@Injectable()
export class HealthService {
  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async check(): Promise<HealthResponseDto> {
    if (!this.dataSource.isInitialized) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.SERVICE_UNAVAILABLE,
        { messageKey: 'health.databaseNotInitialized' },
      );
    }

    try {
      await this.dataSource.query('SELECT 1');
    } catch (error: unknown) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.SERVICE_UNAVAILABLE,
        {
          messageKey: 'health.databaseHealthCheckFailed',
          cause: error,
        },
      );
    }

    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: Number(process.uptime().toFixed(2)),
      environment: this.configService.get('NODE_ENV', { infer: true }),
      database: 'up',
    };
  }
}
