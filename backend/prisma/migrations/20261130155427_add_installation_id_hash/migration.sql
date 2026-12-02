/*
  Warnings:

  - A unique constraint covering the columns `[installation_id_hash]` on the table `users` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `installation_id_hash` to the `users` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "users" ADD COLUMN     "installation_id_hash" VARCHAR(64) NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "users_installation_id_hash_key" ON "users"("installation_id_hash");
