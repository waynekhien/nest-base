import { Injectable, type NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  REQUEST_ID_HEADER,
  REQUEST_ID_MAX_LENGTH,
  REQUEST_ID_PATTERN,
} from '../constant/security.constant.js';
import type { RequestWithId } from '../interface/request-with-id.interface.js';

interface ResponseWithHeader {
  setHeader(name: string, value: string): void;
}

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(
    request: RequestWithId,
    response: ResponseWithHeader,
    next: () => void,
  ): void {
    const requestId = this.resolveRequestId(request);

    request.requestId = requestId;
    response.setHeader(REQUEST_ID_HEADER, requestId);

    next();
  }

  private resolveRequestId(request: RequestWithId): string {
    const headerValue = request.headers?.[REQUEST_ID_HEADER];
    const candidate = Array.isArray(headerValue) ? headerValue[0] : headerValue;

    if (
      typeof candidate === 'string' &&
      candidate.length > 0 &&
      candidate.length <= REQUEST_ID_MAX_LENGTH &&
      REQUEST_ID_PATTERN.test(candidate)
    ) {
      return candidate;
    }

    return randomUUID();
  }
}
