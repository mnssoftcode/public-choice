import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';

import { AuthService } from './auth.service.js';
import { AccessTokenGuard } from './guards/access-token.guard.js';

import { CreateAnonymousAccountDto } from './dto/create-anonymous-account.dto.js';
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
}
