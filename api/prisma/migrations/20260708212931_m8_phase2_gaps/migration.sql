-- AlterTable
ALTER TABLE "lesson_translations" ADD COLUMN "steps_json" TEXT;

-- AlterTable
ALTER TABLE "live_participants" ADD COLUMN "question_started_at" DATETIME;

-- AlterTable
ALTER TABLE "live_tests" ADD COLUMN "per_question_seconds" INTEGER;

-- CreateTable
CREATE TABLE "test_collections" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    "deleted_at" DATETIME
);

-- CreateTable
CREATE TABLE "test_collection_translations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "collection_id" TEXT NOT NULL,
    "lang" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    CONSTRAINT "test_collection_translations_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "test_collections" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "test_collection_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "collection_id" TEXT NOT NULL,
    "test_id" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "test_collection_items_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "test_collections" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "test_collection_items_test_id_fkey" FOREIGN KEY ("test_id") REFERENCES "tests" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "duel_queue" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "lang" TEXT NOT NULL DEFAULT 'uz',
    "matched_duel_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "telegram_id" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "username" TEXT,
    "phone" TEXT,
    "language" TEXT NOT NULL DEFAULT 'uz',
    "is_premium" BOOLEAN NOT NULL DEFAULT false,
    "role" TEXT NOT NULL DEFAULT 'user',
    "is_blocked" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);
INSERT INTO "new_users" ("created_at", "full_name", "id", "is_premium", "language", "phone", "role", "telegram_id", "updated_at", "username") SELECT "created_at", "full_name", "id", "is_premium", "language", "phone", "role", "telegram_id", "updated_at", "username" FROM "users";
DROP TABLE "users";
ALTER TABLE "new_users" RENAME TO "users";
CREATE UNIQUE INDEX "users_telegram_id_key" ON "users"("telegram_id");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "test_collection_translations_collection_id_lang_key" ON "test_collection_translations"("collection_id", "lang");

-- CreateIndex
CREATE UNIQUE INDEX "test_collection_items_collection_id_test_id_key" ON "test_collection_items"("collection_id", "test_id");

-- CreateIndex
CREATE UNIQUE INDEX "duel_queue_user_id_key" ON "duel_queue"("user_id");
