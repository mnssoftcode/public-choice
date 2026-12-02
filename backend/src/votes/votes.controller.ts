import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import type {} from '../auth/interfaces/authenticated-request.interface.js';

import { AccessTokenGuard } from '../auth/guards/access-token.guard.js';
import { CreateVoteDto } from './dto/create-vote.dto.js';
import { ChangeVoteDto } from './dto/change-vote.dto.js';
import { VotesService } from './votes.service.js';
import { VoteHistoryQueryDto } from './dto/vote-history-query.dto.js';
import { Throttle } from '@nestjs/throttler';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
  };
}

@Controller('votes')
@UseGuards(AccessTokenGuard)
export class VotesController {
  constructor(private readonly votesService: VotesService) {}
  @Get('me')
  getMyVotes(@Req() req: AuthenticatedRequest) {
    return this.votesService.getMyVotes(req.user.id);
  }
  @Post()
  @Throttle({
    default: {
      limit: 20,
      ttl: 60_000,
    },
  })
  createVote(@Req() req: AuthenticatedRequest, @Body() dto: CreateVoteDto) {
    return this.votesService.createVote(
      req.user.id,
      dto.categoryId,
      dto.personId,
    );
  }
  @Get('me/history')
  getMyVoteHistory(
    @Req() req: AuthenticatedRequest,
    @Query() query: VoteHistoryQueryDto,
  ) {
    return this.votesService.getMyVoteHistory(req.user.id, query);
  }
  @Patch(':categoryId')
  @Throttle({
    default: {
      limit: 10,
      ttl: 60_000,
    },
  })
  changeVote(
    @Req() req: AuthenticatedRequest,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @Body() dto: ChangeVoteDto,
  ) {
    return this.votesService.changeVote(req.user.id, categoryId, dto.personId);
  }
}
