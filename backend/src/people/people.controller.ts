import { Controller, Get, Param, Query } from '@nestjs/common';

import { PeopleService } from './people.service.js';
import { PeopleQueryDto } from './dto/people-query.dto.js';

@Controller()
export class PeopleController {
  constructor(private readonly peopleService: PeopleService) {}

  @Get('people')
  findAll(@Query() query: PeopleQueryDto) {
    return this.peopleService.findAll(query);
  }
  @Get('people/leaderboard')
  getGlobalLeaderboard(@Query() query: PeopleQueryDto) {
    return this.peopleService.getGlobalLeaderboard(query);
  }

  @Get('people/:slug')
  findBySlug(@Param('slug') slug: string) {
    return this.peopleService.findBySlug(slug);
  }
  @Get('people/:slug/statistics')
  getPersonStatistics(@Param('slug') slug: string) {
    return this.peopleService.getPersonStatistics(slug);
  }

  @Get('categories/:categorySlug/people')
  findByCategory(
    @Param('categorySlug') categorySlug: string,
    @Query() query: PeopleQueryDto,
  ) {
    return this.peopleService.findByCategory(categorySlug, query);
  }
}
