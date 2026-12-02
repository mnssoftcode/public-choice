import {
  IsIn,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateAnonymousAccountDto {
  @IsUUID('4')
  installationId!: string;

  @IsIn(['android', 'ios'])
  platform!: 'android' | 'ios';

  @IsString()
  @MinLength(8)
  @MaxLength(255)
  @Matches(/^[A-Za-z0-9._:-]+$/)
  deviceIdentity!: string;
}
