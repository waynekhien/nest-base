import {
  CallHandler,
  ExecutionContext,
  HttpStatus,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { DEFAULT_SUCCESS_MESSAGE } from '../constant/response.constant.js';
import { RAW_RESPONSE_KEY } from '../decorator/raw-response.decorator.js';
import { RESPONSE_MESSAGE_KEY } from '../decorator/response-message.decorator.js';
import { SuccessResponseDto } from '../dto/success-response.dto.js';
import { isPaginatedResult } from '../util/is-paginated-result.util.js';

interface HttpResponseWithStatusCode {
  statusCode?: number;
}

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const isRawResponse = this.reflector.getAllAndOverride<boolean | undefined>(
      RAW_RESPONSE_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (isRawResponse) {
      return next.handle();
    }

    const customMessage = this.reflector.getAllAndOverride<string | undefined>(
      RESPONSE_MESSAGE_KEY,
      [context.getHandler(), context.getClass()],
    );
    const successMessage = customMessage ?? DEFAULT_SUCCESS_MESSAGE;

    const response = context
      .switchToHttp()
      .getResponse<HttpResponseWithStatusCode>();

    return next.handle().pipe(
      map((body: unknown) => {
        if (response.statusCode === HttpStatus.NO_CONTENT) {
          return body;
        }

        return this.wrapBody(body, successMessage);
      }),
    );
  }

  private wrapBody(body: unknown, message: string): SuccessResponseDto {
    if (isPaginatedResult(body)) {
      return {
        success: true,
        message,
        data: body.data,
        meta: body.meta,
      };
    }

    return {
      success: true,
      message,
      data: body,
    };
  }
}
