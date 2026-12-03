-- CreateEnum
CREATE TYPE "EnrichmentStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'NOT_FOUND', 'FAILED');

-- AlterTable
ALTER TABLE "people"
ADD COLUMN "image_license_url" VARCHAR(2048),
ADD COLUMN "image_original_url" VARCHAR(2048);

-- AlterTable
ALTER TABLE "proposals"
ADD COLUMN "enrichment_status" "EnrichmentStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN "enrichment_attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "enrichment_error" VARCHAR(500),
ADD COLUMN "enriched_at" TIMESTAMPTZ(3),
ADD COLUMN "enrichment_bio" VARCHAR(1000),
ADD COLUMN "enrichment_article_url" VARCHAR(2048),
ADD COLUMN "image_url" VARCHAR(2048),
ADD COLUMN "image_original_url" VARCHAR(2048),
ADD COLUMN "image_source" VARCHAR(100),
ADD COLUMN "image_author" VARCHAR(255),
ADD COLUMN "image_license" VARCHAR(100),
ADD COLUMN "image_license_url" VARCHAR(2048),
ADD COLUMN "image_source_page_url" VARCHAR(2048),
ADD COLUMN "image_attribution" VARCHAR(500);

-- CreateTable
CREATE TABLE "enrichment_jobs" (
  "id" UUID NOT NULL,
  "proposal_id" UUID NOT NULL,
  "status" "EnrichmentStatus" NOT NULL DEFAULT 'PENDING',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "max_attempts" INTEGER NOT NULL DEFAULT 3,
  "next_attempt_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "locked_at" TIMESTAMPTZ(3),
  "last_error" VARCHAR(500),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "enrichment_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "enrichment_jobs_proposal_id_key" ON "enrichment_jobs"("proposal_id");
CREATE INDEX "enrichment_jobs_status_next_attempt_at_idx" ON "enrichment_jobs"("status", "next_attempt_at");

-- AddForeignKey
ALTER TABLE "enrichment_jobs"
ADD CONSTRAINT "enrichment_jobs_proposal_id_fkey"
FOREIGN KEY ("proposal_id") REFERENCES "proposals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
