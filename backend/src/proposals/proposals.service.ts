import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  Prisma,
  ProposalStatus,
  ProposalType,
} from '../generated/prisma/client.js';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateProposalDto } from './dto/create-proposal.dto.js';
import { ProposalsQueryDto } from './dto/proposals-query.dto.js';

type TransactionClient = Prisma.TransactionClient;

@Injectable()
export class ProposalsService {
  constructor(private readonly prisma: PrismaService) {}

  private getThreshold(type: ProposalType): number {
    return type === ProposalType.PERSON ? 100 : 500;
  }

  private createSlug(value: string, maxLength = 80): string {
    const slug = value
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, maxLength)
      .replace(/-+$/g, '');

    return slug || 'community-proposal';
  }

  async findAll(userId: string, query: ProposalsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const where: Prisma.ProposalWhereInput = {
      status: {
        in: [ProposalStatus.OPEN, ProposalStatus.PUBLISHED],
      },
      ...(query.type ? { type: query.type } : {}),
    };

    const [proposals, total] = await this.prisma.$transaction([
      this.prisma.proposal.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          targetCategory: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          publishedPerson: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          publishedCategory: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          supports: {
            where: { userId },
            select: { userId: true },
          },
        },
      }),

      this.prisma.proposal.count({ where }),
    ]);

    return {
      data: proposals.map(({ supports, ...proposal }) => ({
        ...proposal,
        supportedByUser: supports.length > 0,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async create(userId: string, dto: CreateProposalDto) {
    const title = dto.title.trim();
    const description = dto.description?.trim() || null;

    if (title.length < 2) {
      throw new BadRequestException('Proposal title is too short.');
    }

    if (
      dto.type === ProposalType.PERSON &&
      !dto.targetCategoryId
    ) {
      throw new BadRequestException(
        'A person proposal must belong to a category.',
      );
    }

    if (
      dto.type === ProposalType.CATEGORY &&
      dto.targetCategoryId
    ) {
      throw new BadRequestException(
        'A category proposal cannot have a target category.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.targetCategoryId) {
        const category = await tx.category.findFirst({
          where: {
            id: dto.targetCategoryId,
            status: 'ACTIVE',
          },
          select: { id: true },
        });

        if (!category) {
          throw new NotFoundException(
            'Target category was not found or is inactive.',
          );
        }
      }

      const duplicate = await tx.proposal.findFirst({
        where: {
          type: dto.type,
          status: {
            in: [ProposalStatus.OPEN, ProposalStatus.PUBLISHED],
          },
          title: {
            equals: title,
            mode: 'insensitive',
          },
          ...(dto.targetCategoryId
            ? { targetCategoryId: dto.targetCategoryId }
            : {}),
        },
        select: { id: true },
      });

      if (duplicate) {
        throw new ConflictException(
          'A similar proposal already exists.',
        );
      }

      // The creator automatically contributes the first support.
      const proposal = await tx.proposal.create({
        data: {
          type: dto.type,
          title,
          description,
          threshold: this.getThreshold(dto.type),
          supportCount: 1,
          createdById: userId,
          targetCategoryId: dto.targetCategoryId ?? null,
          supports: {
            create: { userId },
          },
        },
        include: {
          targetCategory: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
        },
      });

      return {
        ...proposal,
        supportedByUser: true,
      };
    });
  }

  async support(userId: string, proposalId: string) {
    return this.prisma.$transaction(async (tx) => {
      // Serialize support operations for this proposal.
      await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id
        FROM proposals
        WHERE id = ${proposalId}::uuid
        FOR UPDATE
      `;

      const proposal = await tx.proposal.findUnique({
        where: { id: proposalId },
      });

      if (!proposal) {
        throw new NotFoundException('Proposal not found.');
      }

      if (proposal.status !== ProposalStatus.OPEN) {
        throw new ConflictException(
          'This proposal is no longer accepting support.',
        );
      }

      const existingSupport = await tx.proposalSupport.findUnique({
        where: {
          proposalId_userId: {
            proposalId,
            userId,
          },
        },
      });

      if (existingSupport) {
        throw new ConflictException(
          'You have already supported this proposal.',
        );
      }

      await tx.proposalSupport.create({
        data: {
          proposalId,
          userId,
        },
      });

      const updatedProposal = await tx.proposal.update({
        where: { id: proposalId },
        data: {
          supportCount: { increment: 1 },
        },
      });

      let published = false;

      if (updatedProposal.supportCount >= updatedProposal.threshold) {
        await this.publishProposal(tx, updatedProposal);
        published = true;
      }

      const result = await tx.proposal.findUniqueOrThrow({
        where: { id: proposalId },
        include: {
          targetCategory: {
            select: { id: true, name: true, slug: true },
          },
          publishedPerson: {
            select: { id: true, name: true, slug: true },
          },
          publishedCategory: {
            select: { id: true, name: true, slug: true },
          },
        },
      });

      return {
        proposal: {
          ...result,
          supportedByUser: true,
        },
        published,
      };
    });
  }

  private async publishProposal(
    tx: TransactionClient,
    proposal: {
      id: string;
      type: ProposalType;
      title: string;
      description: string | null;
      targetCategoryId: string | null;
    },
  ): Promise<void> {
    const publishedAt = new Date();

    if (proposal.type === ProposalType.PERSON) {
      if (!proposal.targetCategoryId) {
        throw new BadRequestException(
          'Person proposal has no target category.',
        );
      }

      const category = await tx.category.findFirst({
        where: {
          id: proposal.targetCategoryId,
          status: 'ACTIVE',
        },
        select: { id: true },
      });

      if (!category) {
        throw new NotFoundException(
          'Target category is no longer active.',
        );
      }

      const baseSlug = this.createSlug(proposal.title, 145);

      let slug = baseSlug;
      let person = await tx.person.findUnique({
        where: { slug },
      });

      // Avoid a slug collision with a different personality.
      if (
        person &&
        person.name.toLowerCase() !== proposal.title.toLowerCase()
      ) {
        slug = `${baseSlug}-${proposal.id.slice(0, 8)}`;

        person = await tx.person.findUnique({
          where: { slug },
        });
      }

      if (person) {
        if (person.status !== 'ACTIVE') {
          person = await tx.person.update({
            where: { id: person.id },
            data: { status: 'ACTIVE' },
          });
        }
      } else {
        person = await tx.person.create({
          data: {
            name: proposal.title,
            slug,
            bio: proposal.description,
          },
        });
      }

      await tx.categoryPerson.createMany({
        data: [{
          categoryId: proposal.targetCategoryId,
          personId: person.id,
        }],
        skipDuplicates: true,
      });

      await tx.proposal.update({
        where: { id: proposal.id },
        data: {
          status: ProposalStatus.PUBLISHED,
          publishedAt,
          publishedPersonId: person.id,
        },
      });

      return;
    }

    const baseSlug = this.createSlug(proposal.title, 85);

    let slug = baseSlug;
    let category = await tx.category.findUnique({
      where: { slug },
    });

    if (
      category &&
      category.name.toLowerCase() !== proposal.title.toLowerCase()
    ) {
      slug = `${baseSlug}-${proposal.id.slice(0, 8)}`;

      category = await tx.category.findUnique({
        where: { slug },
      });
    }

    if (category) {
      if (category.status !== 'ACTIVE') {
        category = await tx.category.update({
          where: { id: category.id },
          data: { status: 'ACTIVE' },
        });
      }
    } else {
      const lastCategory = await tx.category.findFirst({
        orderBy: { sortOrder: 'desc' },
        select: { sortOrder: true },
      });

      category = await tx.category.create({
        data: {
          name: proposal.title,
          slug,
          description: proposal.description,
          sortOrder: (lastCategory?.sortOrder ?? 0) + 1,
          isFeatured: false,
        },
      });
    }

    await tx.proposal.update({
      where: { id: proposal.id },
      data: {
        status: ProposalStatus.PUBLISHED,
        publishedAt,
        publishedCategoryId: category.id,
      },
    });
  }
}
