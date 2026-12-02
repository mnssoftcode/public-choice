import { Controller, Get, Param, Query } from '@nestjs/common';

import { CategoriesService } from './categories.service.js';

import { CategoriesQueryDto } from './dto/categories-query.dto.js';
import { FeaturedCategoriesQueryDto } from './dto/featured-categories-query.dto.js';
import { LeaderboardQueryDto } from './dto/leaderboard-query.dto.js';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  findAll(@Query() query: CategoriesQueryDto) {
    return this.categoriesService.findAll(query);
  }

  @Get('featured')
  findFeatured(@Query() query: FeaturedCategoriesQueryDto) {
    return this.categoriesService.findFeatured(query.limit);
  }
  @Get(':slug/leaderboard')
  getLeaderboard(
    @Param('slug') slug: string,
    @Query() query: LeaderboardQueryDto,
  ) {
    return this.categoriesService.getLeaderboard(slug, query);
  }

  @Get(':slug')
  findBySlug(@Param('slug') slug: string) {
    return this.categoriesService.findBySlug(slug);
  }
}
