-- AlterTable
ALTER TABLE "attempts" ADD COLUMN "meta" TEXT;

-- AlterTable
ALTER TABLE "question_translations" ADD COLUMN "explanation" TEXT;

-- CreateTable
CREATE TABLE "review_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "stage" INTEGER NOT NULL DEFAULT 0,
    "due_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lapses" INTEGER NOT NULL DEFAULT 0,
    "correct_days" INTEGER NOT NULL DEFAULT 0,
    "last_correct_at" DATETIME,
    "suspended" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "review_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "review_items_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "review_items_user_id_suspended_due_at_idx" ON "review_items"("user_id", "suspended", "due_at");

-- CreateIndex
CREATE UNIQUE INDEX "review_items_user_id_question_id_key" ON "review_items"("user_id", "question_id");
