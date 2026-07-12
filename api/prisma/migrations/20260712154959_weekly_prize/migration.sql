-- CreateTable
CREATE TABLE "prize_settings" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'singleton',
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "prize1" INTEGER NOT NULL DEFAULT 100000,
    "prize2" INTEGER NOT NULL DEFAULT 50000,
    "prize3" INTEGER NOT NULL DEFAULT 25000,
    "ref_weight" INTEGER NOT NULL DEFAULT 50,
    "test_weight" INTEGER NOT NULL DEFAULT 5,
    "ref_cap_weekly" INTEGER NOT NULL DEFAULT 20,
    "test_cap_weekly" INTEGER NOT NULL DEFAULT 50,
    "active_tests" INTEGER NOT NULL DEFAULT 2,
    "pass_percent" INTEGER NOT NULL DEFAULT 60,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "weekly_winners" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "week_start" DATETIME NOT NULL,
    "rank" INTEGER NOT NULL,
    "user_id" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "ref_count" INTEGER NOT NULL,
    "test_points" INTEGER NOT NULL,
    "prize_amount" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "note" TEXT,
    "paid_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "weekly_winners_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "weekly_winners_week_start_rank_key" ON "weekly_winners"("week_start", "rank");
