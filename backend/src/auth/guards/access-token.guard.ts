import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { createHash } from 'node:crypto';

import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthenticatedRequest } from '../interfaces/authenticated-request.interface.js';

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const authorization = request.headers.authorization;

    const match = /^Bearer\s+([A-Za-z0-9_-]{43})$/i.exec(authorization ?? '');

    if (!match) {
      throw new UnauthorizedException('Valid access token required');
    }

    const tokenHash = createHash('sha256').update(match[1]).digest('hex');

    const user = await this.prisma.user.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        countryCode: true,
        status: true,
      },
    });

    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Invalid or inactive access token');
    }

    request.user = user;

    return true;
  }
}
