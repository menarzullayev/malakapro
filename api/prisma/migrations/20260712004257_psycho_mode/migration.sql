-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_simulators" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "module_id" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "tier" TEXT NOT NULL DEFAULT 'free',
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "pass_percent" INTEGER NOT NULL DEFAULT 60,
    "color" TEXT,
    "stats" TEXT NOT NULL DEFAULT '[]',
    "ranks" TEXT NOT NULL DEFAULT '[]',
    "mode" TEXT NOT NULL DEFAULT 'sim',
    "archetypes" TEXT NOT NULL DEFAULT '[]',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    "deleted_at" DATETIME,
    CONSTRAINT "simulators_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "simulator_modules" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_simulators" ("color", "created_at", "deleted_at", "id", "is_active", "is_deleted", "is_demo", "module_id", "order", "pass_percent", "ranks", "stats", "tier", "updated_at") SELECT "color", "created_at", "deleted_at", "id", "is_active", "is_deleted", "is_demo", "module_id", "order", "pass_percent", "ranks", "stats", "tier", "updated_at" FROM "simulators";
DROP TABLE "simulators";
ALTER TABLE "new_simulators" RENAME TO "simulators";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
