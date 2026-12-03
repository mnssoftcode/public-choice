import { Module } from '@nestjs/common';

import { EnrichmentService } from './enrichment.service.js';
import { WikimediaService } from './wikimedia.service.js';

@Module({
  providers: [EnrichmentService, WikimediaService],
  exports: [EnrichmentService, WikimediaService],
})
export class EnrichmentModule {}
