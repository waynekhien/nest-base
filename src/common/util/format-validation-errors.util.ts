import { ValidationTypes, type ValidationError } from 'class-validator';
import {
  VALIDATION_MESSAGE,
  VALIDATION_MESSAGE_PARAMS,
} from '../constant/validation-message.constant.js';
import type { AppLocale } from '../enum/locale.enum.js';
import type { I18nService } from '../i18n/i18n.service.js';

function formatConstraintMessage(
  constraintKey: string,
  message: string,
  propertyPath: string,
  i18nService: I18nService,
  locale: AppLocale,
): string {
  if (constraintKey === ValidationTypes.WHITELIST) {
    return i18nService.translate(
      VALIDATION_MESSAGE.NON_WHITELISTED_PROPERTY,
      locale,
      { property: propertyPath },
    );
  }

  if (i18nService.isTranslationKey(message)) {
    return i18nService.translate(
      message,
      locale,
      VALIDATION_MESSAGE_PARAMS[message],
    );
  }

  return message;
}

export function formatValidationErrors(
  errors: ValidationError[],
  i18nService: I18nService,
  locale: AppLocale,
  parentPath = '',
): Record<string, string[]> {
  const formattedErrors: Record<string, string[]> = {};

  for (const error of errors) {
    const propertyPath = parentPath
      ? `${parentPath}.${error.property}`
      : error.property;

    if (error.constraints) {
      formattedErrors[propertyPath] = Object.entries(error.constraints).map(
        ([constraintKey, message]) =>
          formatConstraintMessage(
            constraintKey,
            message,
            propertyPath,
            i18nService,
            locale,
          ),
      );
    }

    if (error.children?.length) {
      Object.assign(
        formattedErrors,
        formatValidationErrors(
          error.children,
          i18nService,
          locale,
          propertyPath,
        ),
      );
    }
  }

  return formattedErrors;
}
