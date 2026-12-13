import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { OAUTH_EXCHANGE_CODE_MAX_LENGTH } from '../../../common/constant/oauth.constant.js';
import { VALIDATION_MESSAGE } from '../../../common/constant/validation-message.constant.js';

export class ExchangeOAuthCodeDto {
  @ApiProperty({
    example: 'k9aP3xExampleOneTimeExchangeCode',
    description: 'Mã đổi phiên OAuth dùng một lần (hiệu lực 60 giây)',
    maxLength: OAUTH_EXCHANGE_CODE_MAX_LENGTH,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: VALIDATION_MESSAGE.OAUTH_CODE_STRING })
  @IsNotEmpty({ message: VALIDATION_MESSAGE.OAUTH_CODE_REQUIRED })
  @MaxLength(OAUTH_EXCHANGE_CODE_MAX_LENGTH, {
    message: VALIDATION_MESSAGE.OAUTH_CODE_MAX_LENGTH,
  })
  code: string;
}
