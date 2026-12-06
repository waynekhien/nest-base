import { Injectable, ParseUUIDPipe } from '@nestjs/common';
import { ERROR_RESPONSE } from '../constant/error-response.constant.js';
import { VALIDATION_MESSAGE } from '../constant/validation-message.constant.js';
import { ServerException } from '../exception/server.exception.js';

@Injectable()
export class ParseUuidParamPipe extends ParseUUIDPipe {
  constructor() {
    super({
      exceptionFactory: () =>
        ServerException.fromErrorResponse({
          ...ERROR_RESPONSE.BAD_REQUEST,
          message: VALIDATION_MESSAGE.UUID_INVALID,
        }),
    });
  }
}
