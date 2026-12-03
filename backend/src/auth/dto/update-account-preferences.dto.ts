import { IsISO31661Alpha2, IsString, Matches } from 'class-validator';

export class UpdateAccountPreferencesDto {
  @IsString()
  @IsISO31661Alpha2()
  @Matches(/^[A-Z]{2}$/, {
    message: 'countryCode must be a two-letter uppercase country code.',
  })
  countryCode!: string;
}
