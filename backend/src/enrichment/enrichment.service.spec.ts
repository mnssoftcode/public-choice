import { describe, expect, it, vi } from 'vitest';

import { EnrichmentStatus } from '../generated/prisma/client.js';
import { EnrichmentService } from './enrichment.service.js';

function createHarness() {
  const tx = {
    enrichmentJob: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
    proposal: {
      findUniqueOrThrow: vi.fn(),
      update: vi.fn(),
    },
    person: {
      findUniqueOrThrow: vi.fn(),
      update: vi.fn(),
    },
    $queryRaw: vi.fn(),
  };
  const prisma = {
    ...tx,
    $transaction: vi.fn(async (operation: unknown) => {
      if (typeof operation === 'function') return operation(tx);
      return Promise.all(operation as Promise<unknown>[]);
    }),
  };
  const wikimedia = { enrichPerson: vi.fn() };
  const service = new EnrichmentService(prisma as never, wikimedia as never);

  return { service, prisma, tx, wikimedia };
}

function claimedJob() {
  return {
    id: 'job-id',
    proposalId: 'proposal-id',
    status: EnrichmentStatus.PROCESSING,
    lockToken: 'owner-token',
    attempts: 1,
    maxAttempts: 3,
    proposal: {
      id: 'proposal-id',
      title: 'Ada Lovelace',
      targetCategory: { name: 'Entrepreneurs' },
    },
  } as never;
}

describe('EnrichmentService ownership and preservation', () => {
  it('claims a job with a unique lock token and lease', async () => {
    const { service, prisma } = createHarness();
    prisma.enrichmentJob.findFirst
      .mockResolvedValueOnce({ id: 'job-id' })
      .mockImplementationOnce(async (args) => ({
        ...claimedJob(),
        lockToken: args.where.lockToken,
      }));
    prisma.enrichmentJob.updateMany.mockResolvedValue({ count: 1 });
    prisma.proposal.update.mockResolvedValue({});

    const job = await service['claimNextJob']();

    expect(job?.lockToken).toEqual(expect.any(String));
    expect(prisma.enrichmentJob.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: EnrichmentStatus.PROCESSING,
          lockToken: expect.any(String),
          leaseExpiresAt: expect.any(Date),
        }),
      }),
    );
    expect(prisma.enrichmentJob.findFirst).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: expect.objectContaining({
          id: 'job-id',
          status: EnrichmentStatus.PROCESSING,
          lockToken: expect.any(String),
          leaseExpiresAt: { gt: expect.any(Date) },
        }),
      }),
    );
  });

  it('renews a lease only for its current owner', async () => {
    const { service, prisma } = createHarness();
    prisma.enrichmentJob.updateMany.mockResolvedValue({ count: 1 });

    await expect(service['renewLease']('job-id', 'owner-token')).resolves.toBe(true);
    expect(prisma.enrichmentJob.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: EnrichmentStatus.PROCESSING,
          lockToken: 'owner-token',
          leaseExpiresAt: { gt: expect.any(Date) },
        }),
      }),
    );

    prisma.enrichmentJob.updateMany.mockResolvedValue({ count: 0 });
    await expect(service['renewLease']('job-id', 'wrong-token')).resolves.toBe(false);
  });

  it('recovers only an expired processing job and clears its lease', async () => {
    const { service, prisma, tx } = createHarness();
    prisma.enrichmentJob.findMany.mockResolvedValue([{ id: 'job-id', proposalId: 'proposal-id' }]);
    tx.enrichmentJob.updateMany.mockResolvedValue({ count: 1 });
    tx.proposal.update.mockResolvedValue({});

    await service['recoverStalledJobs']();

    expect(tx.enrichmentJob.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: EnrichmentStatus.PROCESSING }),
        data: expect.objectContaining({
          status: EnrichmentStatus.PENDING,
          lockToken: null,
          leaseExpiresAt: null,
        }),
      }),
    );
  });

  it('does not save a result after ownership has been lost', async () => {
    const { service, tx } = createHarness();
    tx.enrichmentJob.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service['saveProposalResult'](claimedJob(), {
        found: true,
        bio: 'Biography',
        articleUrl: 'https://example.test/article',
        image: null,
      }),
    ).resolves.toBe(false);

    expect(tx.proposal.update).not.toHaveBeenCalled();
  });

  it('does not retry or fail a job after ownership has been lost', async () => {
    const { service, tx } = createHarness();
    tx.enrichmentJob.updateMany.mockResolvedValue({ count: 0 });

    await expect(service['failOrRetryJob'](claimedJob(), 'network error')).resolves.toBe(false);
    expect(tx.proposal.update).not.toHaveBeenCalled();
  });

  it('stops a running worker before saving when its heartbeat loses ownership', async () => {
    const { service, prisma, wikimedia } = createHarness();
    wikimedia.enrichPerson.mockResolvedValue({
      found: true,
      bio: 'Biography',
      articleUrl: 'https://example.test/article',
      image: null,
    });
    prisma.enrichmentJob.updateMany.mockResolvedValue({ count: 0 });
    const save = vi.spyOn(service as never, 'saveProposalResult');

    await service['processJob'](claimedJob());

    expect(save).not.toHaveBeenCalled();
  });

  it('preserves existing proposal biography and image data for an incomplete result', async () => {
    const { service, tx } = createHarness();
    tx.enrichmentJob.updateMany.mockResolvedValue({ count: 1 });
    tx.proposal.findUniqueOrThrow.mockResolvedValue({
      id: 'proposal-id',
      imageUrl: 'https://images.example/existing.jpg',
      enrichmentBio: 'Existing biography',
      enrichmentArticleUrl: 'https://example.test/existing',
    });
    tx.proposal.update.mockResolvedValue({ publishedPersonId: null });

    await expect(
      service['saveProposalResult'](claimedJob(), {
        found: true,
        bio: null,
        articleUrl: null,
        image: null,
      }),
    ).resolves.toBe(true);

    const update = tx.proposal.update.mock.calls[0][0].data;
    expect(update.enrichmentBio).toBeUndefined();
    expect(update.enrichmentArticleUrl).toBeUndefined();
    expect(update.imageUrl).toBeUndefined();
  });

  it('copies image metadata only when the Person has no image bundle', async () => {
    const { service, tx } = createHarness();
    tx.proposal.findUniqueOrThrow.mockResolvedValue({
      enrichmentBio: 'Proposal biography',
      description: null,
      imageUrl: 'https://images.example/proposal.jpg',
      imageOriginalUrl: 'https://images.example/proposal-original.jpg',
      imageSource: 'Wikimedia Commons',
      imageAuthor: 'Author',
      imageLicense: 'CC BY',
      imageLicenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      imageSourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Proposal.jpg',
      imageAttribution: 'Photo by Author; CC BY',
    });
    tx.person.findUniqueOrThrow.mockResolvedValue({
      id: 'person-id',
      bio: 'Curated biography',
      imageUrl: 'https://images.example/current.jpg',
    });

    await service.copyProposalDataToPerson('proposal-id', 'person-id');
    expect(tx.person.update).not.toHaveBeenCalled();

    tx.person.findUniqueOrThrow.mockResolvedValue({
      id: 'person-id',
      bio: null,
      imageUrl: null,
    });
    await service.copyProposalDataToPerson('proposal-id', 'person-id');

    expect(tx.person.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          imageUrl: 'https://images.example/proposal.jpg',
          imageLicense: 'CC BY',
          imageAttribution: 'Photo by Author; CC BY',
        }),
      }),
    );
  });

  it.each([EnrichmentStatus.FAILED, EnrichmentStatus.NOT_FOUND])(
    'requeues a %s job',
    async (status) => {
      const { service, tx } = createHarness();
      tx.enrichmentJob.findUnique.mockResolvedValue({ id: 'job-id', status });
      tx.enrichmentJob.updateMany.mockResolvedValue({ count: 1 });
      tx.proposal.update.mockResolvedValue({});
      vi.spyOn(service, 'processDueJobs').mockResolvedValue();

      await expect(service.enqueueProposal('proposal-id')).resolves.toBe(true);
      expect(tx.enrichmentJob.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: EnrichmentStatus.PENDING, attempts: 0 }),
        }),
      );
    },
  );

  it('does not reset a processing job when enqueueProposal is called', async () => {
    const { service, tx } = createHarness();
    tx.enrichmentJob.findUnique.mockResolvedValue({
      id: 'job-id',
      status: EnrichmentStatus.PROCESSING,
    });

    await expect(service.enqueueProposal('proposal-id')).resolves.toBe(false);
    expect(tx.enrichmentJob.updateMany).not.toHaveBeenCalled();
    expect(tx.proposal.update).not.toHaveBeenCalled();
  });
});
