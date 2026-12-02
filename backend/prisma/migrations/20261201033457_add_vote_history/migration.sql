-- CreateEnum
CREATE TYPE "VoteHistoryAction" AS ENUM ('CAST', 'CHANGE');

-- CreateTable
CREATE TABLE "vote_history" (
    "id" UUID NOT NULL,
    "vote_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "action" "VoteHistoryAction" NOT NULL,
    "previous_person_id" UUID,
    "previous_person_name" VARCHAR(120),
    "new_person_id" UUID NOT NULL,
    "new_person_name" VARCHAR(120) NOT NULL,
    "changed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vote_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vote_history_user_id_changed_at_idx" ON "vote_history"("user_id", "changed_at");

-- CreateIndex
CREATE INDEX "vote_history_category_id_changed_at_idx" ON "vote_history"("category_id", "changed_at");

-- CreateIndex
CREATE INDEX "vote_history_vote_id_changed_at_idx" ON "vote_history"("vote_id", "changed_at");

-- AddForeignKey
ALTER TABLE "vote_history" ADD CONSTRAINT "vote_history_vote_id_fkey" FOREIGN KEY ("vote_id") REFERENCES "votes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vote_history" ADD CONSTRAINT "vote_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vote_history" ADD CONSTRAINT "vote_history_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vote_history" ADD CONSTRAINT "vote_history_previous_person_id_fkey" FOREIGN KEY ("previous_person_id") REFERENCES "people"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vote_history" ADD CONSTRAINT "vote_history_new_person_id_fkey" FOREIGN KEY ("new_person_id") REFERENCES "people"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
