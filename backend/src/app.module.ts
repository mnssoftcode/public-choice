import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CategoriesModule } from './categories/categories.module.js';

import { PeopleModule } from './people/people.module.js';
import { VotesModule } from './votes/votes.module.js';
import { ProposalsModule } from './proposals/proposals.module.js';

import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,

      validate: (config) => {
        const databaseUrl = config.DATABASE_URL;

        if (typeof databaseUrl !== 'string' || !databaseUrl.trim()) {
          throw new Error(
            'Environment validation failed: DATABASE_URL is required.',
          );
        }

        let parsedUrl: URL;

        try {
          parsedUrl = new URL(databaseUrl);
        } catch {
          throw new Error(
            'Environment validation failed: DATABASE_URL must be a valid URL.',
          );
        }

        if (!['postgres:', 'postgresql:'].includes(parsedUrl.protocol)) {
          throw new Error(
            'Environment validation failed: DATABASE_URL must use PostgreSQL.',
          );
        }
        const deviceIdHmacSecret = config.DEVICE_ID_HMAC_SECRET;

        if (
          typeof deviceIdHmacSecret !== 'string' ||
          !/^[a-f0-9]{64}$/i.test(deviceIdHmacSecret)
        ) {
          throw new Error(
            'Environment validation failed: DEVICE_ID_HMAC_SECRET must be a 64-character hexadecimal secret.',
          );
        }

        return config;
      },
    }),
    PrismaModule,
    AuthModule,
    CategoriesModule,
    PeopleModule,
    VotesModule,
    ProposalsModule,
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60_000,
          limit: 120,
        },
      ],
    }),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
