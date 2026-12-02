import { Module } from "@nestjs/common";

import { PrismaModule } from "../prisma/prisma.module.js";
import { AccessTokenGuard } from "../auth/guards/access-token.guard.js";
import { VotesController } from "./votes.controller.js";
import { VotesService } from "./votes.service.js";

@Module({
  imports: [PrismaModule],
  controllers: [VotesController],
  providers: [VotesService, AccessTokenGuard],
})
export class VotesModule {}