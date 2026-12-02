import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { VoteHistoryQueryDto } from './dto/vote-history-query.dto.js';

const VOTE_CHANGE_LOCK_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class VotesService {
  constructor(private readonly prisma: PrismaService) {}

  async getMyVotes(userId: string) {
    const votes = await this.prisma.vote.findMany({
      where: {
        userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        createdAt: true,
        lastChangedAt: true,
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
            status: true,
          },
        },
        person: {
          select: {
            id: true,
            name: true,
            slug: true,
            imageUrl: true,
            status: true,
          },
        },
      },
    });

    const now = new Date();

    const data = votes.map((vote) => {
      const nextChangeAllowedAt = this.getNextChangeAllowedAt(
        vote.lastChangedAt,
      );

      return {
        ...vote,
        nextChangeAllowedAt,
        canChange:
          now >= nextChangeAllowedAt && vote.category.status === 'ACTIVE',
      };
    });

    return {
      data,
      total: data.length,
    };
  }

  async getMyVoteHistory(userId: string, query: VoteHistoryQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where = { userId };

    const [history, total] = await this.prisma.$transaction([
      this.prisma.voteHistory.findMany({
        where,
        orderBy: [{ changedAt: 'desc' }, { id: 'desc' }],
        skip,
        take: limit,
        select: {
          id: true,
          voteId: true,
          action: true,
          previousPersonId: true,
          previousPersonName: true,
          newPersonId: true,
          newPersonName: true,
          changedAt: true,
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
        },
      }),

      this.prisma.voteHistory.count({ where }),
    ]);

    return {
      data: history,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private async validatePersonInCategory(
    categoryId: string,
    personId: string,
  ): Promise<string> {
    const membership = await this.prisma.categoryPerson.findUnique({
      where: {
        categoryId_personId: {
          categoryId,
          personId,
        },
      },
      select: {
        category: {
          select: { status: true },
        },
        person: {
          select: {
            status: true,
            name: true,
          },
        },
      },
    });

    if (
      !membership ||
      membership.category.status !== 'ACTIVE' ||
      membership.person.status !== 'ACTIVE'
    ) {
      throw new NotFoundException('Active person not found in this category');
    }

    return membership.person.name;
  }

  private getNextChangeAllowedAt(lastChangedAt: Date): Date {
    return new Date(lastChangedAt.getTime() + VOTE_CHANGE_LOCK_MS);
  }

  async createVote(userId: string, categoryId: string, personId: string) {
    const newPersonName = await this.validatePersonInCategory(
      categoryId,
      personId,
    );

    try {
      const vote = await this.prisma.$transaction(async (tx) => {
        const createdVote = await tx.vote.create({
          data: {
            userId,
            categoryId,
            personId,
          },
          select: {
            id: true,
            categoryId: true,
            personId: true,
            createdAt: true,
            lastChangedAt: true,
          },
        });

        await tx.voteHistory.create({
          data: {
            voteId: createdVote.id,
            userId,
            categoryId,
            action: 'CAST',
            previousPersonId: null,
            previousPersonName: null,
            newPersonId: personId,
            newPersonName,
          },
        });

        return createdVote;
      });

      return {
        message: 'Vote recorded successfully',
        vote: {
          ...vote,
          nextChangeAllowedAt: this.getNextChangeAllowedAt(vote.lastChangedAt),
        },
      };
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('You have already voted in this category');
      }

      throw error;
    }
  }

  async changeVote(userId: string, categoryId: string, newPersonId: string) {
    const newPersonName = await this.validatePersonInCategory(
      categoryId,
      newPersonId,
    );

    const existingVote = await this.prisma.vote.findUnique({
      where: {
        userId_categoryId: {
          userId,
          categoryId,
        },
      },
      select: {
        id: true,
        personId: true,
        lastChangedAt: true,
        person: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!existingVote) {
      throw new NotFoundException('You have not voted in this category');
    }

    if (existingVote.personId === newPersonId) {
      throw new ConflictException('You have already voted for this person');
    }

    const nextChangeAllowedAt = this.getNextChangeAllowedAt(
      existingVote.lastChangedAt,
    );

    const now = new Date();

    if (now < nextChangeAllowedAt) {
      throw new ConflictException({
        message: 'You can change your vote only once every 7 days',
        nextChangeAllowedAt: nextChangeAllowedAt.toISOString(),
      });
    }

    const updatedVote = await this.prisma.$transaction(async (tx) => {
      const result = await tx.vote.updateMany({
        where: {
          id: existingVote.id,
          lastChangedAt: existingVote.lastChangedAt,
        },
        data: {
          personId: newPersonId,
          lastChangedAt: now,
        },
      });

      if (result.count === 0) {
        throw new ConflictException(
          'Your vote was updated by another request. Please refresh.',
        );
      }

      // Record the old and new selections atomically.
      await tx.voteHistory.create({
        data: {
          voteId: existingVote.id,
          userId,
          categoryId,
          action: 'CHANGE',
          previousPersonId: existingVote.personId,
          previousPersonName: existingVote.person.name,
          newPersonId,
          newPersonName,
        },
      });

      const updated = await tx.vote.findUnique({
        where: {
          id: existingVote.id,
        },
        select: {
          id: true,
          categoryId: true,
          personId: true,
          createdAt: true,
          lastChangedAt: true,
        },
      });

      if (!updated) {
        throw new NotFoundException('Vote not found');
      }

      return updated;
    });

    return {
      message: 'Vote changed successfully',
      vote: {
        ...updatedVote,
        nextChangeAllowedAt: this.getNextChangeAllowedAt(
          updatedVote.lastChangedAt,
        ),
      },
    };
  }
}
