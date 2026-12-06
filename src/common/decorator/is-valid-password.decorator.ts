import { registerDecorator, type ValidationOptions } from 'class-validator';
import {
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN_LENGTH,
  PASSWORD_STRENGTH_PATTERN,
} from '../constant/user.constant.js';
import { VALIDATION_MESSAGE } from '../constant/validation-message.constant.js';

export function IsValidPassword(
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isValidPassword',
      target: target.constructor,
      propertyName: String(propertyName),
      options: {
        message: VALIDATION_MESSAGE.PASSWORD_STRENGTH,
        ...validationOptions,
      },
      validator: {
        validate(value: unknown): boolean {
          if (typeof value !== 'string') {
            return false;
          }

          if (value.length < PASSWORD_MIN_LENGTH) {
            return false;
          }

          if (Buffer.byteLength(value, 'utf8') > PASSWORD_MAX_BYTES) {
            return false;
          }

          return PASSWORD_STRENGTH_PATTERN.test(value);
        },
      },
    });
  };
}
