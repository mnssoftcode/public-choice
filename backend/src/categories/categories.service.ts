import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

import { CategoriesQueryDto } from './dto/categories-query.dto.js';
import { LeaderboardQueryDto } from './dto/leaderboard-query.dto.js';
@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: CategoriesQueryDto) {
    const page = query.page;
    const limit = query.limit;
    const search = query.search?.trim();

    const where = {
      status: 'ACTIVE' as const,
      ...(search
        ? {
            OR: [
              {
                name: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
              {
                description: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const skip = (page - 1) * limit;

    const [categories, total] = await this.prisma.$transaction([
      this.prisma.category.findMany({
        where,
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          isFeatured: true,
          sortOrder: true,
          createdAt: true,
        },
      }),

      this.prisma.category.count({ where }),
    ]);

    return {
      data: categories,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getLeaderboard(slug: string, query: LeaderboardQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    // Find the requested active category.
    const category = await this.prisma.category.findFirst({
      where: {
        slug,
        status: 'ACTIVE',
      },
      select: {
        id: true,
        name: true,
        slug: true,
      },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Fetch active people and their category-specific vote counts.
    const [people, voteGroups] = await Promise.all([
      this.prisma.person.findMany({
        where: {
          status: 'ACTIVE',
          categoryPeople: {
            some: {
              categoryId: category.id,
            },
          },
        },
        select: {
          id: true,
          name: true,
          slug: true,
          bio: true,
          imageUrl: true,
        },
      }),

      this.prisma.vote.groupBy({
        by: ['personId'],
        where: {
          categoryId: category.id,
        },
        _count: {
          _all: true,
        },
      }),
    ]);

    // Map vote counts to their corresponding people.
    const voteCountMap = new Map(
      voteGroups.map((group) => [group.personId, group._count._all]),
    );

    const leaderboard = people
      .map((person) => ({
        ...person,
        voteCount: voteCountMap.get(person.id) ?? 0,
      }))
      .sort(
        (a, b) => b.voteCount - a.voteCount || a.name.localeCompare(b.name),
      );

    // Competition ranking: 1, 2, 2, 4.
    let currentRank = 0;
    let previousVoteCount: number | null = null;

    const rankedPeople = leaderboard.map((person, index) => {
      if (person.voteCount !== previousVoteCount) {
        currentRank = index + 1;
        previousVoteCount = person.voteCount;
      }

      return {
        ...person,
        rank: currentRank,
      };
    });

    // Apply pagination after calculating ranks.
    const total = rankedPeople.length;
    const skip = (page - 1) * limit;

    return {
      category,
      data: rankedPeople.slice(skip, skip + limit),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findFeatured(limit = 6) {
    const categories = await this.prisma.category.findMany({
      where: {
        status: 'ACTIVE',
        isFeatured: true,
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      take: limit,
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        isFeatured: true,
      },
    });

    return {
      data: categories,
    };
  }

  async findBySlug(slug: string) {
    const category = await this.prisma.category.findFirst({
      where: {
        slug,
        status: 'ACTIVE',
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        isFeatured: true,
        sortOrder: true,
        createdAt: true,
      },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return {
      data: category,
    };
  }
}
