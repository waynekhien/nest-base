import {
  registerDecorator,
  type ValidationArguments,
  type ValidationOptions,
} from 'class-validator';
import { DATE_OF_BIRTH_MIN_YEAR } from '../constant/user.constant.js';
import { VALIDATION_MESSAGE } from '../constant/validation-message.constant.js';
import {
  isCalendarDateInFutureUtc,
  parseCalendarDate,
} from '../util/parse-calendar-date.util.js';

export function IsValidDateOfBirth(
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isValidDateOfBirth',
      target: target.constructor,
      propertyName: String(propertyName),
      options: validationOptions,
      validator: {
        validate(value: unknown): boolean {
          if (typeof value !== 'string') {
            return false;
          }

          const parsedDate = parseCalendarDate(value);
          if (!parsedDate) {
            return false;
          }

          if (parsedDate.year < DATE_OF_BIRTH_MIN_YEAR) {
            return false;
          }

          return !isCalendarDateInFutureUtc(parsedDate);
        },
        defaultMessage(args?: ValidationArguments): string {
          const value: unknown = args?.value;
          if (typeof value !== 'string') {
            return VALIDATION_MESSAGE.DATE_OF_BIRTH_STRING;
          }

          const parsedDate = parseCalendarDate(value);
          if (!parsedDate) {
            return VALIDATION_MESSAGE.DATE_OF_BIRTH_INVALID;
          }

          if (parsedDate.year < DATE_OF_BIRTH_MIN_YEAR) {
            return VALIDATION_MESSAGE.DATE_OF_BIRTH_MIN;
          }

          return VALIDATION_MESSAGE.DATE_OF_BIRTH_FUTURE;
        },
      },
    });
  };
}
