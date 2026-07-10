-- CreateTable
CREATE TABLE "live_answers" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "session_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "option_id" TEXT NOT NULL,
    "is_correct" BOOLEAN NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "live_answers_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "live_sessions" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "duel_answers" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "duel_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "option_id" TEXT NOT NULL,
    "is_correct" BOOLEAN NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "duel_answers_duel_id_fkey" FOREIGN KEY ("duel_id") REFERENCES "duels" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_simulator_attempts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "simulator_id" TEXT NOT NULL,
    "stats" TEXT NOT NULL DEFAULT '{}',
    "answered_situations" TEXT NOT NULL DEFAULT '[]',
    "score" INTEGER NOT NULL DEFAULT 0,
    "rank" TEXT,
    "status" TEXT NOT NULL DEFAULT 'in_progress',
    "started_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" DATETIME,
    CONSTRAINT "simulator_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "simulator_attempts_simulator_id_fkey" FOREIGN KEY ("simulator_id") REFERENCES "simulators" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_simulator_attempts" ("finished_at", "id", "rank", "score", "simulator_id", "started_at", "stats", "status", "user_id") SELECT "finished_at", "id", "rank", "score", "simulator_id", "started_at", "stats", "status", "user_id" FROM "simulator_attempts";
DROP TABLE "simulator_attempts";
ALTER TABLE "new_simulator_attempts" RENAME TO "simulator_attempts";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "live_answers_session_id_user_id_question_id_key" ON "live_answers"("session_id", "user_id", "question_id");

-- CreateIndex
CREATE UNIQUE INDEX "duel_answers_duel_id_user_id_question_id_key" ON "duel_answers"("duel_id", "user_id", "question_id");
