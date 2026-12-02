-- CreateEnum
CREATE TYPE "ProposalType" AS ENUM ('PERSON', 'CATEGORY');

-- CreateEnum
CREATE TYPE "ProposalStatus" AS ENUM ('OPEN', 'PUBLISHED', 'REJECTED');

-- CreateTable
CREATE TABLE "proposals" (
    "id" UUID NOT NULL,
    "type" "ProposalType" NOT NULL,
    "status" "ProposalStatus" NOT NULL DEFAULT 'OPEN',
    "title" VARCHAR(120) NOT NULL,
    "description" VARCHAR(500),
    "threshold" INTEGER NOT NULL,
    "support_count" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "target_category_id" UUID,
    "published_person_id" UUID,
    "published_category_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "published_at" TIMESTAMPTZ(3),

    CONSTRAINT "proposals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "proposal_supports" (
    "proposal_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "proposal_supports_pkey" PRIMARY KEY ("proposal_id","user_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "proposals_published_person_id_key" ON "proposals"("published_person_id");

-- CreateIndex
CREATE UNIQUE INDEX "proposals_published_category_id_key" ON "proposals"("published_category_id");

-- CreateIndex
CREATE INDEX "proposals_type_status_created_at_idx" ON "proposals"("type", "status", "created_at");

-- CreateIndex
CREATE INDEX "proposals_target_category_id_status_idx" ON "proposals"("target_category_id", "status");

-- CreateIndex
CREATE INDEX "proposal_supports_user_id_created_at_idx" ON "proposal_supports"("user_id", "created_at");

-- AddForeignKey
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_target_category_id_fkey" FOREIGN KEY ("target_category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_published_person_id_fkey" FOREIGN KEY ("published_person_id") REFERENCES "people"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_published_category_id_fkey" FOREIGN KEY ("published_category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proposal_supports" ADD CONSTRAINT "proposal_supports_proposal_id_fkey" FOREIGN KEY ("proposal_id") REFERENCES "proposals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proposal_supports" ADD CONSTRAINT "proposal_supports_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
