import { CustomDecorator, SetMetadata } from '@nestjs/common';
import type { TranslationKey } from '../i18n/i18n.type.js';

export const RESPONSE_MESSAGE_KEY = 'responseMessage';

export const ResponseMessage = (messageKey: TranslationKey): CustomDecorator =>
  SetMetadata(RESPONSE_MESSAGE_KEY, messageKey);
