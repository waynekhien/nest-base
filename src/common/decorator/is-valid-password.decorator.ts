import { registerDecorator, type ValidationOptions } from 'class-validator';
import {
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN_LENGTH,
  PASSWORD_STRENGTH_PATTERN,
} from '../constant/user.constant.js';

export function IsValidPassword(
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isValidPassword',
      target: target.constructor,
      propertyName: String(propertyName),
      options: {
        message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters, at most ${PASSWORD_MAX_BYTES} UTF-8 bytes, contain uppercase, lowercase, and a digit, without leading or trailing spaces`,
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
