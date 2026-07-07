-- CreateTable
CREATE TABLE "simulator_modules" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "category" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "tier" TEXT NOT NULL DEFAULT 'free',
    "is_premium" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    "deleted_at" DATETIME
);

-- CreateTable
CREATE TABLE "simulator_module_translations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "module_id" TEXT NOT NULL,
    "lang" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    CONSTRAINT "simulator_module_translations_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "simulator_modules" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "simulators" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "module_id" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "tier" TEXT NOT NULL DEFAULT 'free',
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "pass_percent" INTEGER NOT NULL DEFAULT 60,
    "color" TEXT,
    "stats" TEXT NOT NULL DEFAULT '[]',
    "ranks" TEXT NOT NULL DEFAULT '[]',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    "deleted_at" DATETIME,
    CONSTRAINT "simulators_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "simulator_modules" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "simulator_translations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "simulator_id" TEXT NOT NULL,
    "lang" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "intro_text" TEXT,
    "description" TEXT,
    CONSTRAINT "simulator_translations_simulator_id_fkey" FOREIGN KEY ("simulator_id") REFERENCES "simulators" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "situations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "simulator_id" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "situations_simulator_id_fkey" FOREIGN KEY ("simulator_id") REFERENCES "simulators" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "situation_translations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "situation_id" TEXT NOT NULL,
    "lang" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    CONSTRAINT "situation_translations_situation_id_fkey" FOREIGN KEY ("situation_id") REFERENCES "situations" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "choices" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "situation_id" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "stat_effects" TEXT NOT NULL DEFAULT '{}',
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "choices_situation_id_fkey" FOREIGN KEY ("situation_id") REFERENCES "situations" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "choice_translations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "choice_id" TEXT NOT NULL,
    "lang" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    CONSTRAINT "choice_translations_choice_id_fkey" FOREIGN KEY ("choice_id") REFERENCES "choices" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "simulator_attempts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "simulator_id" TEXT NOT NULL,
    "stats" TEXT NOT NULL DEFAULT '{}',
    "score" INTEGER NOT NULL DEFAULT 0,
    "rank" TEXT,
    "status" TEXT NOT NULL DEFAULT 'in_progress',
    "started_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" DATETIME,
    CONSTRAINT "simulator_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "simulator_attempts_simulator_id_fkey" FOREIGN KEY ("simulator_id") REFERENCES "simulators" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "simulator_module_translations_module_id_lang_key" ON "simulator_module_translations"("module_id", "lang");

-- CreateIndex
CREATE UNIQUE INDEX "simulator_translations_simulator_id_lang_key" ON "simulator_translations"("simulator_id", "lang");

-- CreateIndex
CREATE UNIQUE INDEX "situation_translations_situation_id_lang_key" ON "situation_translations"("situation_id", "lang");

-- CreateIndex
CREATE UNIQUE INDEX "choice_translations_choice_id_lang_key" ON "choice_translations"("choice_id", "lang");
