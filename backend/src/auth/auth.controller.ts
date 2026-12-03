import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { AuthService } from './auth.service.js';
import { AccessTokenGuard } from './guards/access-token.guard.js';

import { CreateAnonymousAccountDto } from './dto/create-anonymous-account.dto.js';
import { UpdateAccountPreferencesDto } from './dto/update-account-preferences.dto.js';
import type { AuthenticatedRequest } from './interfaces/authenticated-request.interface.js';
import { Throttle } from '@nestjs/throttler';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('anonymous')
  @Throttle({
    default: {
      limit: 5,
      ttl: 60_000,
    },
  })
  createAnonymousAccount(@Body() dto: CreateAnonymousAccountDto) {
    return this.authService.createAnonymousAccount(dto);
  }

  @Get('me')
  @UseGuards(AccessTokenGuard)
  getCurrentUser(@Req() request: AuthenticatedRequest) {
    return {
      user: request.user,
    };
  }

  @Patch('me/preferences')
  @UseGuards(AccessTokenGuard)
  updatePreferences(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateAccountPreferencesDto,
  ) {
    return this.authService.updateCountryCode(
      request.user.id,
      dto.countryCode,
    );
  }
}
