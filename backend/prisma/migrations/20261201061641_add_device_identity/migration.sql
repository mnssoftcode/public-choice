/*
  Warnings:

  - A unique constraint covering the columns `[device_identity_hash]` on the table `users` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "users" ADD COLUMN     "device_identity_hash" VARCHAR(64);

-- CreateIndex
CREATE UNIQUE INDEX "users_device_identity_hash_key" ON "users"("device_identity_hash");
