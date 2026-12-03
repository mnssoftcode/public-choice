import { randomUUID } from 'node:crypto';

import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';

import { EnrichmentStatus, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { type EnrichmentResult, WikimediaService } from './wikimedia.service.js';

const JOB_INTERVAL_MS = 30_000;
const LEASE_DURATION_MS = 90_000;
const HEARTBEAT_INTERVAL_MS = 20_000;

type ClaimedJob = Prisma.EnrichmentJobGetPayload<{
  include: {
    proposal: {
      include: {
        targetCategory: { select: { name: true } };
      };
    };
  };
}>;

function isUsable(value: string | null | undefined): value is string {
  return Boolean(value?.trim());
}

@Injectable()
export class EnrichmentService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(EnrichmentService.name);
  private interval: NodeJS.Timeout | null = null;
  private isProcessing = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly wikimedia: WikimediaService,
  ) {}

  onApplicationBootstrap(): void {
    void this.processDueJobs().catch((error: unknown) => this.logProcessingError(error));
    this.interval = setInterval(() => {
      void this.processDueJobs().catch((error: unknown) => this.logProcessingError(error));
    }, JOB_INTERVAL_MS);
  }

  onModuleDestroy(): void {
    if (this.interval) clearInterval(this.interval);
  }

  async enqueueProposal(proposalId: string): Promise<boolean> {
    const requeued = await this.prisma.$transaction(async (tx) => {
      const job = await tx.enrichmentJob.findUnique({
        where: { proposalId },
        select: { id: true, status: true },
      });

      if (!job) {
        await tx.enrichmentJob.create({ data: { proposalId } });
        await tx.proposal.update({
          where: { id: proposalId },
          data: {
            enrichmentStatus: EnrichmentStatus.PENDING,
            enrichmentAttempts: 0,
            enrichmentError: null,
          },
        });
        return true;
      }

      if (
        job.status === EnrichmentStatus.PROCESSING ||
        job.status === EnrichmentStatus.COMPLETED ||
        job.status === EnrichmentStatus.PENDING
      ) {
        return false;
      }

      const updated = await tx.enrichmentJob.updateMany({
        where: {
          id: job.id,
          status: { in: [EnrichmentStatus.FAILED, EnrichmentStatus.NOT_FOUND] },
        },
        data: {
          status: EnrichmentStatus.PENDING,
          attempts: 0,
          nextAttemptAt: new Date(),
          lockedAt: null,
          lockToken: null,
          leaseExpiresAt: null,
          lastError: null,
        },
      });

      if (updated.count !== 1) return false;

      await tx.proposal.update({
        where: { id: proposalId },
        data: {
          enrichmentStatus: EnrichmentStatus.PENDING,
          enrichmentAttempts: 0,
          enrichmentError: null,
        },
      });
      return true;
    });

    if (requeued) {
      void this.processDueJobs().catch((error: unknown) => this.logProcessingError(error));
    }

    return requeued;
  }

  private async recoverStalledJobs(): Promise<void> {
    const now = new Date();
    const candidates = await this.prisma.enrichmentJob.findMany({
      where: {
        status: EnrichmentStatus.PROCESSING,
        OR: [{ leaseExpiresAt: null }, { leaseExpiresAt: { lte: now } }],
      },
      select: { id: true, proposalId: true },
    });

    for (const candidate of candidates) {
      await this.prisma.$transaction(async (tx) => {
        const recovered = await tx.enrichmentJob.updateMany({
          where: {
            id: candidate.id,
            status: EnrichmentStatus.PROCESSING,
            OR: [{ leaseExpiresAt: null }, { leaseExpiresAt: { lte: now } }],
          },
          data: {
            status: EnrichmentStatus.PENDING,
            lockedAt: null,
            lockToken: null,
            leaseExpiresAt: null,
            nextAttemptAt: now,
          },
        });

        if (recovered.count !== 1) return;

        await tx.proposal.update({
          where: { id: candidate.proposalId },
          data: { enrichmentStatus: EnrichmentStatus.PENDING },
        });
      });
    }
  }

  private async claimNextJob(): Promise<ClaimedJob | null> {
    const now = new Date();
    const candidate = await this.prisma.enrichmentJob.findFirst({
      where: {
        status: EnrichmentStatus.PENDING,
        nextAttemptAt: { lte: now },
      },
      orderBy: [{ nextAttemptAt: 'asc' }, { createdAt: 'asc' }],
      select: { id: true },
    });

    if (!candidate) return null;

    const lockToken = randomUUID();
    const claimed = await this.prisma.enrichmentJob.updateMany({
      where: {
        id: candidate.id,
        status: EnrichmentStatus.PENDING,
        nextAttemptAt: { lte: now },
      },
      data: {
        status: EnrichmentStatus.PROCESSING,
        lockedAt: now,
        lockToken,
        leaseExpiresAt: new Date(now.getTime() + LEASE_DURATION_MS),
        attempts: { increment: 1 },
      },
    });

    if (claimed.count !== 1) return null;

    // Read back only the job still owned by this claim. Another worker may
    // have recovered and reclaimed it after our conditional update.
    const job = await this.prisma.enrichmentJob.findFirst({
      where: {
        id: candidate.id,
        status: EnrichmentStatus.PROCESSING,
        lockToken,
        leaseExpiresAt: { gt: new Date() },
      },
      include: {
        proposal: {
          include: { targetCategory: { select: { name: true } } },
        },
      },
    });

    if (!job) return null;

    await this.prisma.proposal.update({
      where: { id: job.proposalId },
      data: {
        enrichmentStatus: EnrichmentStatus.PROCESSING,
        enrichmentAttempts: job.attempts,
        enrichmentError: null,
      },
    });

    return job;
  }

  private async renewLease(jobId: string, lockToken: string): Promise<boolean> {
    const renewed = await this.prisma.enrichmentJob.updateMany({
      where: {
        id: jobId,
        status: EnrichmentStatus.PROCESSING,
        lockToken,
        leaseExpiresAt: { gt: new Date() },
      },
      data: {
        lockedAt: new Date(),
        leaseExpiresAt: new Date(Date.now() + LEASE_DURATION_MS),
      },
    });

    return renewed.count === 1;
  }

  private async processJob(job: ClaimedJob): Promise<void> {
    const lockToken = job.lockToken;
    if (!lockToken) {
      this.logger.error(`Claimed enrichment job ${job.id} has no lock token.`);
      return;
    }

    let ownershipLost = false;
    let heartbeatInFlight = false;
    let heartbeatTask: Promise<void> | null = null;
    const heartbeat = async (): Promise<void> => {
      if (ownershipLost || heartbeatInFlight) return;
      heartbeatInFlight = true;
      heartbeatTask = (async () => {
        try {
          if (!(await this.renewLease(job.id, lockToken))) {
            ownershipLost = true;
            this.logger.warn(`Enrichment job ${job.id} lost its lease.`);
          }
        } catch (error) {
          ownershipLost = true;
          const message = error instanceof Error ? error.message : 'Unknown lease renewal error.';
          this.logger.error(`Unable to renew lease for enrichment job ${job.id}: ${message}`);
        } finally {
          heartbeatInFlight = false;
        }
      })();
      await heartbeatTask;
    };

    const heartbeatInterval = setInterval(() => {
      void heartbeat();
    }, HEARTBEAT_INTERVAL_MS);

    try {
      const result = await this.wikimedia.enrichPerson({
        name: job.proposal.title,
        categoryName: job.proposal.targetCategory?.name,
      });

      await heartbeat();
      if (ownershipLost) return;

      if (!(await this.saveProposalResult(job, result))) {
        this.logger.warn(`Enrichment job ${job.id} finished after losing its lease.`);
      }
    } catch (error) {
      if (ownershipLost) return;

      const message = error instanceof Error ? error.message : 'Unknown enrichment error.';
      if (!(await this.failOrRetryJob(job, message))) {
        this.logger.warn(`Enrichment job ${job.id} failed after losing its lease.`);
      } else {
        this.logger.warn(`Enrichment job ${job.id} failed: ${message}`);
      }
    } finally {
      clearInterval(heartbeatInterval);
      // Do not let an in-flight heartbeat outlive this worker's cleanup.
      if (heartbeatTask !== null) await Promise.resolve(heartbeatTask);
    }
  }

  private async saveProposalResult(job: ClaimedJob, result: EnrichmentResult): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const transitioned = await tx.enrichmentJob.updateMany({
        where: {
          id: job.id,
          status: EnrichmentStatus.PROCESSING,
          lockToken: job.lockToken,
          leaseExpiresAt: { gt: new Date() },
        },
        data: {
          status: result.found ? EnrichmentStatus.COMPLETED : EnrichmentStatus.NOT_FOUND,
          lockedAt: null,
          lockToken: null,
          leaseExpiresAt: null,
          lastError: null,
        },
      });

      if (transitioned.count !== 1) return false;

      const proposal = await tx.proposal.findUniqueOrThrow({ where: { id: job.proposalId } });
      const image = result.image;
      const canSetImageBundle = !proposal.imageUrl && isUsable(image?.imageUrl);
      const updatedProposal = await tx.proposal.update({
        where: { id: proposal.id },
        data: {
          enrichmentStatus: result.found ? EnrichmentStatus.COMPLETED : EnrichmentStatus.NOT_FOUND,
          enrichmentAttempts: job.attempts,
          enrichmentError: null,
          enrichedAt: new Date(),
          ...(isUsable(result.bio) ? { enrichmentBio: result.bio } : {}),
          ...(isUsable(result.articleUrl) ? { enrichmentArticleUrl: result.articleUrl } : {}),
          ...(canSetImageBundle
            ? {
                imageUrl: image!.imageUrl,
                imageOriginalUrl: image!.imageOriginalUrl ?? proposal.imageOriginalUrl,
                imageSource: image!.imageSource ?? proposal.imageSource,
                imageAuthor: image!.imageAuthor ?? proposal.imageAuthor,
                imageLicense: image!.imageLicense ?? proposal.imageLicense,
                imageLicenseUrl: image!.imageLicenseUrl ?? proposal.imageLicenseUrl,
                imageSourcePageUrl: image!.imageSourcePageUrl ?? proposal.imageSourcePageUrl,
                imageAttribution: image!.imageAttribution ?? proposal.imageAttribution,
              }
            : {}),
        },
      });

      if (updatedProposal.publishedPersonId) {
        await this.copyProposalDataToPersonInTransaction(tx, updatedProposal, updatedProposal.publishedPersonId);
      }

      return true;
    });
  }

  private async failOrRetryJob(job: ClaimedJob, message: string): Promise<boolean> {
    const retry = job.attempts < job.maxAttempts;
    const nextAttemptAt = new Date(Date.now() + 60_000 * 2 ** Math.max(job.attempts - 1, 0));

    return this.prisma.$transaction(async (tx) => {
      const transitioned = await tx.enrichmentJob.updateMany({
        where: {
          id: job.id,
          status: EnrichmentStatus.PROCESSING,
          lockToken: job.lockToken,
          leaseExpiresAt: { gt: new Date() },
        },
        data: {
          status: retry ? EnrichmentStatus.PENDING : EnrichmentStatus.FAILED,
          lockedAt: null,
          lockToken: null,
          leaseExpiresAt: null,
          lastError: message.slice(0, 500),
          ...(retry ? { nextAttemptAt } : {}),
        },
      });

      if (transitioned.count !== 1) return false;

      await tx.proposal.update({
        where: { id: job.proposalId },
        data: {
          enrichmentStatus: retry ? EnrichmentStatus.PENDING : EnrichmentStatus.FAILED,
          enrichmentAttempts: job.attempts,
          enrichmentError: message.slice(0, 500),
        },
      });
      return true;
    });
  }

  async copyProposalDataToPerson(proposalId: string, personId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const proposal = await tx.proposal.findUniqueOrThrow({ where: { id: proposalId } });
      await this.copyProposalDataToPersonInTransaction(tx, proposal, personId);
    });
  }

  private async copyProposalDataToPersonInTransaction(
    tx: Prisma.TransactionClient,
    proposal: {
      enrichmentBio: string | null;
      description: string | null;
      imageUrl: string | null;
      imageOriginalUrl: string | null;
      imageSource: string | null;
      imageAuthor: string | null;
      imageLicense: string | null;
      imageLicenseUrl: string | null;
      imageSourcePageUrl: string | null;
      imageAttribution: string | null;
    },
    personId: string,
  ): Promise<void> {
    await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM people WHERE id = ${personId}::uuid FOR UPDATE
    `;
    const person = await tx.person.findUniqueOrThrow({ where: { id: personId } });
    const data = {
      ...(person.bio || !isUsable(proposal.enrichmentBio ?? proposal.description)
        ? {}
        : { bio: proposal.enrichmentBio ?? proposal.description }),
      ...(!person.imageUrl && isUsable(proposal.imageUrl)
        ? {
            imageUrl: proposal.imageUrl,
            imageOriginalUrl: proposal.imageOriginalUrl,
            imageSource: proposal.imageSource,
            imageAuthor: proposal.imageAuthor,
            imageLicense: proposal.imageLicense,
            imageLicenseUrl: proposal.imageLicenseUrl,
            imageSourcePageUrl: proposal.imageSourcePageUrl,
            imageAttribution: proposal.imageAttribution,
          }
        : {}),
    };

    if (Object.keys(data).length > 0) {
      await tx.person.update({ where: { id: personId }, data });
    }
  }

  async processDueJobs(): Promise<void> {
    if (this.isProcessing) return;
    this.isProcessing = true;

    try {
      await this.recoverStalledJobs();
      for (let index = 0; index < 2; index += 1) {
        const job = await this.claimNextJob();
        if (!job) break;
        await this.processJob(job);
      }
    } catch (error) {
      this.logProcessingError(error);
    } finally {
      this.isProcessing = false;
    }
  }

  private logProcessingError(error: unknown): void {
    const message = error instanceof Error ? error.message : 'Unknown queue processing error.';
    this.logger.error(`Unable to process enrichment jobs: ${message}`);
  }
}
