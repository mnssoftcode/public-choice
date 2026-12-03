import { Module } from '@nestjs/common';

import { EnrichmentModule } from '../enrichment/enrichment.module.js';
import { ProposalsController } from './proposals.controller.js';
import { ProposalsService } from './proposals.service.js';

@Module({
  imports: [EnrichmentModule],
  controllers: [ProposalsController],
  providers: [ProposalsService],
})
export class ProposalsModule {}
