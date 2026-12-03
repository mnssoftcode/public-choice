import { describe, expect, it, vi } from 'vitest';

import { ProposalType } from '../generated/prisma/enums.js';
import { EnrichmentService } from '../enrichment/enrichment.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProposalsService } from './proposals.service.js';

function createHarness() {
  const tx = {
    category: {
      findFirst: vi.fn(),
    },
    person: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    proposal: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    categoryPerson: {
      createMany: vi.fn(),
    },
    $queryRaw: vi.fn(),
    $executeRaw: vi.fn().mockResolvedValue(1),
  };

  const prisma = {
    $transaction: vi.fn(async (operation: unknown) => {
      if (typeof operation === 'function') {
        return (operation as (client: typeof tx) => Promise<unknown>)(tx);
      }
      return Promise.all(operation as Promise<unknown>[]);
    }),
  };

  const enrichment = {
    processDueJobs: vi.fn().mockResolvedValue(undefined),
  };

  const service = new ProposalsService(
    prisma as unknown as PrismaService,
    enrichment as unknown as EnrichmentService,
  );

  return { service, prisma, tx, enrichment };
}

const categoryId = '11111111-1111-4111-8111-111111111111';

describe('ProposalsService enrichment lifecycle', () => {
  it('creates a person proposal and its enrichment job in the same transaction', async () => {
    const { service, prisma, tx, enrichment } = createHarness();
    tx.category.findFirst.mockResolvedValue({ id: categoryId });
    tx.person.findFirst.mockResolvedValue(null);
    tx.proposal.findFirst.mockResolvedValue(null);
    tx.proposal.create.mockResolvedValue({
      id: 'proposal-id',
      type: ProposalType.PERSON,
      title: 'Ada Lovelace',
    });

    await service.create('user-id', {
      type: ProposalType.PERSON,
      title: '  Ada Lovelace  ',
      description: '  Mathematician  ',
      targetCategoryId: categoryId,
    });

    expect(prisma.$transaction).toHaveBeenCalledOnce();
    // Duplicate-submission lock is taken before the duplicate check.
    expect(tx.$executeRaw).toHaveBeenCalledOnce();
    expect(tx.$executeRaw.mock.invocationCallOrder[0]).toBeLessThan(
      tx.proposal.findFirst.mock.invocationCallOrder[0],
    );
    expect(tx.proposal.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          title: 'Ada Lovelace',
          description: 'Mathematician',
          supportCount: 1,
          threshold: 100,
          supports: { create: { userId: 'user-id' } },
          enrichmentJob: { create: {} },
        }),
      }),
    );
    expect(enrichment.processDueJobs).toHaveBeenCalledOnce();
  });

  it('publishes a person with enrichment biography and complete image attribution', async () => {
    const { service, tx } = createHarness();
    tx.category.findFirst.mockResolvedValue({ id: categoryId });
    tx.person.findUnique.mockResolvedValue(null);
    tx.person.create.mockResolvedValue({
      id: 'person-id',
      name: 'Ada Lovelace',
      slug: 'ada-lovelace',
    });

    await service['publishProposal'](tx as never, {
      id: 'proposal-id',
      type: ProposalType.PERSON,
      title: 'Ada Lovelace',
      description: 'User description',
      targetCategoryId: categoryId,
      enrichmentBio: 'Enriched biography',
      imageUrl: 'https://images.example/ada.jpg',
      imageOriginalUrl: 'https://images.example/ada-original.jpg',
      imageSource: 'Wikimedia Commons',
      imageAuthor: 'Photographer',
      imageLicense: 'CC BY-SA 4.0',
      imageLicenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      imageSourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Ada.jpg',
      imageAttribution: 'Photographer / CC BY-SA 4.0',
    } as never);

    expect(tx.person.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        name: 'Ada Lovelace',
        bio: 'Enriched biography',
        imageUrl: 'https://images.example/ada.jpg',
        imageAuthor: 'Photographer',
        imageLicense: 'CC BY-SA 4.0',
        imageLicenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
        imageSourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Ada.jpg',
        imageAttribution: 'Photographer / CC BY-SA 4.0',
      }),
    });
    expect(tx.categoryPerson.createMany).toHaveBeenCalledWith({
      data: [{ categoryId, personId: 'person-id' }],
      skipDuplicates: true,
    });
    expect(tx.proposal.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'proposal-id' },
        data: expect.objectContaining({
          status: 'PUBLISHED',
          publishedPersonId: 'person-id',
        }),
      }),
    );
  });

  it('reuses an existing Person when publishing into another category without overwriting their data', async () => {
    const { service, tx } = createHarness();
    const existingPerson = {
      id: 'existing-person-id',
      name: 'Ada Lovelace',
      slug: 'ada-lovelace',
      status: 'ACTIVE',
      bio: 'Existing biography',
      imageUrl: 'https://images.example/existing.jpg',
    };

    tx.category.findFirst.mockResolvedValue({ id: categoryId });
    tx.person.findUnique.mockResolvedValue(existingPerson);
    tx.person.findUniqueOrThrow.mockResolvedValue(existingPerson);

    await service['publishProposal'](tx as never, {
      id: 'proposal-id-2',
      type: ProposalType.PERSON,
      title: 'Ada Lovelace',
      description: 'New category proposal',
      targetCategoryId: categoryId,
      enrichmentBio: 'Different biography',
      imageUrl: 'https://images.example/new.jpg',
      imageOriginalUrl: null,
      imageSource: 'Wikimedia Commons',
      imageAuthor: 'Another photographer',
      imageLicense: 'CC0',
      imageLicenseUrl: null,
      imageSourcePageUrl: null,
      imageAttribution: null,
    } as never);

    expect(tx.person.create).not.toHaveBeenCalled();
    expect(tx.person.update).not.toHaveBeenCalled();
    expect(tx.categoryPerson.createMany).toHaveBeenCalledWith({
      data: [{ categoryId, personId: 'existing-person-id' }],
      skipDuplicates: true,
    });
    expect(tx.proposal.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'proposal-id-2' },
        data: expect.objectContaining({
          publishedPersonId: 'existing-person-id',
        }),
      }),
    );
  });
});
