import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  Logger,
  type NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import type { RequestWithId } from '../interface/request-with-id.interface.js';

interface HttpResponseWithStatusCode {
  statusCode?: number;
}

const UNKNOWN_REQUEST_ID = 'unknown';

@Injectable()
export class HttpLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const httpContext = context.switchToHttp();
    const request = httpContext.getRequest<RequestWithId>();
    const response = httpContext.getResponse<HttpResponseWithStatusCode>();
    const startTime = Date.now();

    return next.handle().pipe(
      tap(() => {
        const durationMs = Date.now() - startTime;
        const requestId = request.requestId ?? UNKNOWN_REQUEST_ID;
        const method = request.method ?? 'UNKNOWN';
        const url = request.originalUrl ?? request.url ?? '';
        const statusCode = response.statusCode ?? 0;

        this.logger.log(
          `[${requestId}] ${method} ${url} ${statusCode} - ${durationMs}ms`,
        );
      }),
    );
  }
}
