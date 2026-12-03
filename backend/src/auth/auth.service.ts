import {
  ConflictException,
  Injectable,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import {
  createHash,
  createHmac,
  randomBytes,
} from 'node:crypto';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateAnonymousAccountDto } from './dto/create-anonymous-account.dto.js';

@Injectable()
export class AuthService {
  private readonly deviceIdHmacSecret: string;

  constructor(
    private readonly prisma: PrismaService,
    configService: ConfigService,
  ) {
    this.deviceIdHmacSecret = configService.getOrThrow<string>(
      'DEVICE_ID_HMAC_SECRET',
    );
  }

  private hashInstallationId(installationId: string): string {
    return createHash('sha256')
      .update(installationId)
      .digest('hex');
  }

  private hashDeviceIdentity(
    platform: string,
    deviceIdentity: string,
  ): string {
    return createHmac(
      'sha256',
      Buffer.from(this.deviceIdHmacSecret, 'hex'),
    )
      .update(`${platform}:${deviceIdentity.trim().toLowerCase()}`)
      .digest('hex');
  }

  private generateAccessToken(): {
    accessToken: string;
    tokenHash: string;
  } {
    const accessToken = randomBytes(32).toString('base64url');

    const tokenHash = createHash('sha256')
      .update(accessToken)
      .digest('hex');

    return { accessToken, tokenHash };
  }

  async updateCountryCode(userId: string, countryCode: string) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { countryCode },
      select: {
        id: true,
        countryCode: true,
        status: true,
        createdAt: true,
      },
    });

    return { user };
  }

  async createAnonymousAccount(dto: CreateAnonymousAccountDto) {
    const installationIdHash = this.hashInstallationId(
      dto.installationId,
    );

    const deviceIdentityHash = this.hashDeviceIdentity(
      dto.platform,
      dto.deviceIdentity,
    );

    try {
      return await this.prisma.$transaction(async (tx) => {
        const [installationUser, deviceUser] = await Promise.all([
          tx.user.findUnique({
            where: { installationIdHash },
            select: {
              id: true,
              status: true,
              deviceIdentityHash: true,
            },
          }),

          tx.user.findUnique({
            where: { deviceIdentityHash },
            select: {
              id: true,
              status: true,
              deviceIdentityHash: true,
            },
          }),
        ]);

        // An installation and device identity must never resolve
        // to two different accounts.
        if (
          installationUser &&
          deviceUser &&
          installationUser.id !== deviceUser.id
        ) {
          throw new ConflictException(
            'Installation and device identity belong to different accounts.',
          );
        }

        // Prevent an installation ID copied from another device
        // from silently taking over an existing account.
        if (
          installationUser?.deviceIdentityHash &&
          installationUser.deviceIdentityHash !== deviceIdentityHash
        ) {
          throw new ConflictException(
            'This installation is associated with a different device identity.',
          );
        }

        const existingUser = installationUser ?? deviceUser;

        if (existingUser) {
          if (existingUser.status !== 'ACTIVE') {
            throw new ConflictException(
              'This anonymous account is inactive.',
            );
          }

          // Restore the existing account and rotate its access token.
          const { accessToken, tokenHash } =
            this.generateAccessToken();

          const user = await tx.user.update({
            where: { id: existingUser.id },
            data: {
              installationIdHash,
              deviceIdentityHash,
              tokenHash,
              lastSeenAt: new Date(),
            },
            select: {
              id: true,
              countryCode: true,
              status: true,
              createdAt: true,
            },
          });

          return {
            user,
            accessToken,
            tokenType: 'Bearer' as const,
            restored: true,
          };
        }

        // No matching identity: create a new anonymous account.
        const { accessToken, tokenHash } =
          this.generateAccessToken();

        const user = await tx.user.create({
          data: {
            installationIdHash,
            deviceIdentityHash,
            tokenHash,
            lastSeenAt: new Date(),
          },
          select: {
            id: true,
            countryCode: true,
            status: true,
            createdAt: true,
          },
        });

        return {
          user,
          accessToken,
          tokenType: 'Bearer' as const,
          restored: false,
        };
      });
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'A device identity conflict occurred. Please retry.',
        );
      }

      throw error;
    }
  }
}
