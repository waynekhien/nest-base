import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { ERROR_RESPONSE } from '../../common/constant/error-response.constant.js';
import { ServerException } from '../../common/exception/server.exception.js';
import type { EnvConfig } from '../../config/env.validation.js';
import { HealthResponseDto } from './dto/health-response.dto.js';

const DATABASE_NOT_INITIALIZED_MESSAGE =
  'Kết nối cơ sở dữ liệu chưa được khởi tạo';
const DATABASE_HEALTH_CHECK_FAILED_MESSAGE =
  'Kiểm tra kết nối cơ sở dữ liệu thất bại';

@Injectable()
export class HealthService {
  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async check(): Promise<HealthResponseDto> {
    if (!this.dataSource.isInitialized) {
      throw ServerException.fromErrorResponse({
        ...ERROR_RESPONSE.SERVICE_UNAVAILABLE,
        message: DATABASE_NOT_INITIALIZED_MESSAGE,
      });
    }

    try {
      await this.dataSource.query('SELECT 1');
    } catch (error: unknown) {
      throw ServerException.fromErrorResponse(
        {
          ...ERROR_RESPONSE.SERVICE_UNAVAILABLE,
          message: DATABASE_HEALTH_CHECK_FAILED_MESSAGE,
        },
        { cause: error },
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
