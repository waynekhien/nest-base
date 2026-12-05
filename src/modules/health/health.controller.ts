import { Controller, Get } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../../common/decorator/public.decorator.js';
import { RawResponse } from '../../common/decorator/raw-response.decorator.js';
import { HealthResponseDto } from './dto/health-response.dto.js';
import { PingResponseDto } from './dto/ping-response.dto.js';
import { HealthService } from './health.service.js';

@ApiTags('Public - Health')
@Public()
@SkipThrottle()
@RawResponse()
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get('ping')
  @ApiOperation({
    summary: 'Kiểm tra phản hồi nhanh từ API server',
    description:
      'Trả về chuỗi pong cùng thời gian hiện tại của server mà không truy vấn cơ sở dữ liệu.',
  })
  @ApiOkResponse({
    description: 'Server phản hồi thành công',
    type: PingResponseDto,
  })
  ping(): PingResponseDto {
    return this.healthService.ping();
  }

  @Get()
  @ApiOperation({
    summary: 'Kiểm tra trạng thái hoạt động của hệ thống',
    description:
      'Trả về tình trạng sống của API server, thời gian uptime và trạng thái kết nối cơ sở dữ liệu.',
  })
  @ApiOkResponse({
    description: 'Hệ thống phản hồi trạng thái thành công',
    type: HealthResponseDto,
  })
  @ApiServiceUnavailableResponse({
    description: 'Không thể kết nối tới cơ sở dữ liệu',
  })
  async check(): Promise<HealthResponseDto> {
    return this.healthService.check();
  }
}
