import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { WikimediaService } from '../src/enrichment/wikimedia.service.js';

type Options = {
  dryRun: boolean;
  force: boolean;
  onlyMissing: boolean;
  limit: number | null;
};

function parseOptions(argv: string[]): Options {
  let limit: number | null = null;

  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--limit') {
      const parsed = Number(argv[index + 1]);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new Error('--limit must be a positive integer.');
      }
      limit = parsed;
    }
  }

  const force = argv.includes('--force');
  const onlyMissing = argv.includes('--only-missing');
  if (force && onlyMissing) {
    throw new Error('--force and --only-missing cannot be used together.');
  }

  return {
    dryRun: argv.includes('--dry-run'),
    force,
    onlyMissing,
    limit,
  };
}

const options = parseOptions(process.argv.slice(2));
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is missing from .env');
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const wikimedia = new WikimediaService();

type Summary = {
  processed: number;
  skipped: number;
  biographies: number;
  images: number;
  missingBio: number;
  missingImage: number;
  notFound: number;
  failures: number;
};

async function main(): Promise<void> {
  const people = await prisma.person.findMany({
    orderBy: { name: 'asc' },
    ...(options.limit ? { take: options.limit } : {}),
    include: {
      categoryPeople: {
        take: 1,
        include: { category: { select: { name: true } } },
      },
    },
  });
  const summary: Summary = {
    processed: 0,
    skipped: 0,
    biographies: 0,
    images: 0,
    missingBio: 0,
    missingImage: 0,
    notFound: 0,
    failures: 0,
  };

  for (const person of people) {
    const needsBio = options.force || !person.bio;
    const needsImage = options.force || !person.imageUrl;

    if (!needsBio && !needsImage) {
      summary.skipped += 1;
      continue;
    }

    summary.processed += 1;
    try {
      const result = await wikimedia.enrichPerson({
        name: person.name,
        categoryName: person.categoryPeople[0]?.category.name,
      });

      if (!result.found) {
        summary.notFound += 1;
        console.warn(`NOT_FOUND  ${person.name}`);
        continue;
      }

      const bio = needsBio ? result.bio : person.bio;
      const image = needsImage ? result.image : null;
      if (bio) summary.biographies += 1;
      else summary.missingBio += 1;
      if (image) summary.images += 1;
      else if (needsImage) summary.missingImage += 1;

      if (!options.dryRun) {
        await prisma.person.update({
          where: { id: person.id },
          data: {
            ...(needsBio && result.bio ? { bio: result.bio } : {}),
            ...(needsImage && image
              ? {
                  imageUrl: image.imageUrl,
                  imageOriginalUrl: image.imageOriginalUrl,
                  imageSource: image.imageSource,
                  imageAuthor: image.imageAuthor,
                  imageLicense: image.imageLicense,
                  imageLicenseUrl: image.imageLicenseUrl,
                  imageSourcePageUrl: image.imageSourcePageUrl,
                  imageAttribution: image.imageAttribution,
                }
              : {}),
          },
        });
      }

      console.log(
        `${options.dryRun ? 'DRY_RUN' : 'UPDATED'}    ${person.name} · bio=${Boolean(bio)} image=${Boolean(image)}`,
      );
    } catch (error) {
      summary.failures += 1;
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error(`FAILED     ${person.name} · ${message}`);
    }
  }

  console.log('\nEnrichment summary');
  console.table(summary);
}

main()
  .catch((error: unknown) => {
    console.error('People enrichment failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
