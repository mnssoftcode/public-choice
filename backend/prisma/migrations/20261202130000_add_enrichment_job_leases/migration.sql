-- AlterTable
ALTER TABLE "enrichment_jobs"
ADD COLUMN "lock_token" UUID,
ADD COLUMN "lease_expires_at" TIMESTAMPTZ(3);
