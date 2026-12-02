import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

import { AccessTokenGuard } from '../auth/guards/access-token.guard.js';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface.js';

import { CreateProposalDto } from './dto/create-proposal.dto.js';
import { ProposalsQueryDto } from './dto/proposals-query.dto.js';
import { ProposalsService } from './proposals.service.js';

@Controller('proposals')
@UseGuards(AccessTokenGuard)
export class ProposalsController {
  constructor(private readonly proposalsService: ProposalsService) {}

  @Get()
  findAll(
    @Req() request: AuthenticatedRequest,
    @Query() query: ProposalsQueryDto,
  ) {
    return this.proposalsService.findAll(request.user.id, query);
  }

  @Post()
  @Throttle({
    default: {
      limit: 5,
      ttl: 60_000,
    },
  })
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateProposalDto,
  ) {
    return this.proposalsService.create(request.user.id, dto);
  }

  @Post(':id/support')
  @Throttle({
    default: {
      limit: 30,
      ttl: 60_000,
    },
  })
  support(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.proposalsService.support(request.user.id, id);
  }
}
