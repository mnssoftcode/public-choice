/*
  Warnings:

  - A unique constraint covering the columns `[user_id,category_id]` on the table `votes` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `category_id` to the `votes` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "votes_person_id_created_at_idx";

-- DropIndex
DROP INDEX "votes_user_id_created_at_idx";

-- DropIndex
DROP INDEX "votes_user_id_person_id_key";

-- AlterTable
ALTER TABLE "votes" ADD COLUMN     "category_id" UUID NOT NULL,
ADD COLUMN     "last_changed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "votes_category_id_person_id_idx" ON "votes"("category_id", "person_id");

-- CreateIndex
CREATE UNIQUE INDEX "votes_user_id_category_id_key" ON "votes"("user_id", "category_id");

-- AddForeignKey
ALTER TABLE "votes" ADD CONSTRAINT "votes_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
