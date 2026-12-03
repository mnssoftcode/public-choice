import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { PeopleQueryDto } from './dto/people-query.dto.js';

@Injectable()
export class PeopleService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: PeopleQueryDto) {
    const page = query.page;
    const limit = query.limit;
    const search = query.search?.trim();

    const where = {
      status: 'ACTIVE' as const,
      ...(search
        ? {
            name: {
              contains: search,
              mode: 'insensitive' as const,
            },
          }
        : {}),
    };

    const [people, total] = await this.prisma.$transaction([
      this.prisma.person.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          name: true,
          slug: true,
          bio: true,
          imageUrl: true,
          categoryPeople: {
            where: {
              category: {
                is: { status: 'ACTIVE' },
              },
            },
            select: {
              category: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                },
              },
            },
          },
        },
      }),

      this.prisma.person.count({ where }),
    ]);

    return {
      data: people.map(({ categoryPeople, ...person }) => ({
        ...person,
        categories: categoryPeople.map(({ category }) => category),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getGlobalLeaderboard(query: PeopleQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const search = query.search?.trim().toLowerCase();

    // Fetch active people belonging to at least one active category.
    const [people, voteGroups] = await Promise.all([
      this.prisma.person.findMany({
        where: {
          status: 'ACTIVE',
          categoryPeople: {
            some: {
              category: {
                is: { status: 'ACTIVE' },
              },
            },
          },
        },
        select: {
          id: true,
          name: true,
          slug: true,
          bio: true,
          imageUrl: true,
          categoryPeople: {
            where: {
              category: {
                is: { status: 'ACTIVE' },
              },
            },
            select: {
              category: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                },
              },
            },
          },
        },
      }),

      // Every category vote contributes one global vote.
      this.prisma.vote.groupBy({
        by: ['personId'],
        where: {
          category: {
            is: { status: 'ACTIVE' },
          },
        },
        _count: {
          _all: true,
        },
      }),
    ]);

    const voteCountMap = new Map(
      voteGroups.map((group) => [group.personId, group._count._all]),
    );

    // Calculate global vote totals.
    const leaderboard = people
      .map(({ categoryPeople, ...person }) => ({
        ...person,
        categories: categoryPeople.map(({ category }) => category),
        voteCount: voteCountMap.get(person.id) ?? 0,
      }))
      .sort(
        (a, b) => b.voteCount - a.voteCount || a.name.localeCompare(b.name),
      );

    // Assign competition ranks: 1, 2, 2, 4.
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

    // Search after ranking so filtered results retain their global rank.
    const filteredPeople = search
      ? rankedPeople.filter((person) =>
          person.name.toLowerCase().includes(search),
        )
      : rankedPeople;

    const total = filteredPeople.length;
    const skip = (page - 1) * limit;

    return {
      data: filteredPeople.slice(skip, skip + limit),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findBySlug(slug: string) {
    const person = await this.prisma.person.findFirst({
      where: {
        slug,
        status: 'ACTIVE',
      },
      select: {
        id: true,
        name: true,
        slug: true,
        bio: true,
        imageUrl: true,
        createdAt: true,
        categoryPeople: {
          where: {
            category: {
              is: { status: 'ACTIVE' },
            },
          },
          select: {
            category: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
      },
    });

    if (!person) {
      throw new NotFoundException('Person not found');
    }

    const { categoryPeople, ...personData } = person;

    return {
      data: {
        ...personData,
        categories: categoryPeople.map(({ category }) => category),
      },
    };
  }

  async getPersonStatistics(slug: string) {
    // Find the active person and their active categories.
    const person = await this.prisma.person.findFirst({
      where: {
        slug,
        status: 'ACTIVE',
      },
      select: {
        id: true,
        name: true,
        slug: true,
        bio: true,
        imageUrl: true,
        categoryPeople: {
          where: {
            category: {
              is: { status: 'ACTIVE' },
            },
          },
          select: {
            categoryId: true,
            category: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
      },
    });

    if (!person) {
      throw new NotFoundException('Person not found');
    }

    // Fetch eligible people and vote totals in one transaction.
    const [eligiblePeople, globalVoteGroups, categoryVoteGroups] =
      await this.prisma.$transaction([
        this.prisma.person.findMany({
          where: {
            status: 'ACTIVE',
            categoryPeople: {
              some: {
                category: {
                  is: { status: 'ACTIVE' },
                },
              },
            },
          },
          select: {
            id: true,
            categoryPeople: {
              where: {
                category: {
                  is: { status: 'ACTIVE' },
                },
              },
              select: {
                categoryId: true,
              },
            },
          },
        }),

        // All category votes contribute to global votes.
        this.prisma.vote.groupBy({
          by: ['personId'],
          where: {
            category: {
              is: { status: 'ACTIVE' },
            },
          },
          _count: {
            _all: true,
          },
        }),

        // Separate vote totals for each person in each category.
        this.prisma.vote.groupBy({
          by: ['categoryId', 'personId'],
          where: {
            category: {
              is: { status: 'ACTIVE' },
            },
          },
          _count: {
            _all: true,
          },
        }),
      ]);

    const globalVoteCounts = new Map(
      globalVoteGroups.map((group) => [group.personId, group._count._all]),
    );

    const categoryVoteCounts = new Map(
      categoryVoteGroups.map((group) => [
        `${group.categoryId}:${group.personId}`,
        group._count._all,
      ]),
    );

    // Calculate global statistics.
    const globalVoteCount = globalVoteCounts.get(person.id) ?? 0;

    const globalRank =
      person.categoryPeople.length > 0
        ? 1 +
          eligiblePeople.filter(
            (candidate) =>
              (globalVoteCounts.get(candidate.id) ?? 0) > globalVoteCount,
          ).length
        : null;

    // Calculate ranking and votes in every active category.
    const categories = person.categoryPeople.map(({ categoryId, category }) => {
      const key = `${categoryId}:${person.id}`;
      const voteCount = categoryVoteCounts.get(key) ?? 0;

      const categoryMembers = eligiblePeople.filter((candidate) =>
        candidate.categoryPeople.some(
          (membership) => membership.categoryId === categoryId,
        ),
      );

      const rank =
        1 +
        categoryMembers.filter((candidate) => {
          const candidateKey = `${categoryId}:${candidate.id}`;

          return (categoryVoteCounts.get(candidateKey) ?? 0) > voteCount;
        }).length;

      return {
        ...category,
        voteCount,
        rank,
      };
    });

    const { categoryPeople: _categoryPeople, ...personData } = person;

    return {
      data: {
        person: personData,
        global: {
          voteCount: globalVoteCount,
          rank: globalRank,
        },
        categories,
      },
    };
  }

  async findByCategory(categorySlug: string, query: PeopleQueryDto) {
    const category = await this.prisma.category.findFirst({
      where: {
        slug: categorySlug,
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

    const page = query.page;
    const limit = query.limit;
    const search = query.search?.trim();

    const where = {
      status: 'ACTIVE' as const,
      categoryPeople: {
        some: {
          categoryId: category.id,
        },
      },
      ...(search
        ? {
            name: {
              contains: search,
              mode: 'insensitive' as const,
            },
          }
        : {}),
    };

    const [people, total] = await this.prisma.$transaction([
      this.prisma.person.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          name: true,
          slug: true,
          bio: true,
          imageUrl: true,
        },
      }),

      this.prisma.person.count({ where }),
    ]);

    return {
      category,
      data: people,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
