import { ValidationTypes, type ValidationError } from 'class-validator';
import { VALIDATION_MESSAGE } from '../constant/validation-message.constant.js';
import { EN_TRANSLATIONS } from '../i18n/en.translation.js';

function formatConstraintMessage(
  constraintKey: string,
  message: string,
  propertyPath: string,
): string {
  if (constraintKey === ValidationTypes.WHITELIST) {
    return EN_TRANSLATIONS[VALIDATION_MESSAGE.NON_WHITELISTED_PROPERTY].replace(
      '{property}',
      propertyPath,
    );
  }

  return message;
}

export function formatValidationErrors(
  errors: ValidationError[],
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
          formatConstraintMessage(constraintKey, message, propertyPath),
      );
    }

    if (error.children?.length) {
      Object.assign(
        formattedErrors,
        formatValidationErrors(error.children, propertyPath),
      );
    }
  }

  return formattedErrors;
}
