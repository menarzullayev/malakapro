-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_material_files" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "topic_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "telegram_file_id" TEXT,
    "deliver_via" TEXT NOT NULL DEFAULT 'http',
    "gate" TEXT NOT NULL DEFAULT 'tier',
    "size_bytes" INTEGER NOT NULL DEFAULT 0,
    "mime_type" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    "deleted_at" DATETIME,
    CONSTRAINT "material_files_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "material_topics" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_material_files" ("created_at", "deleted_at", "id", "is_deleted", "mime_type", "order", "size_bytes", "storage_key", "topic_id", "type", "updated_at") SELECT "created_at", "deleted_at", "id", "is_deleted", "mime_type", "order", "size_bytes", "storage_key", "topic_id", "type", "updated_at" FROM "material_files";
DROP TABLE "material_files";
ALTER TABLE "new_material_files" RENAME TO "material_files";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
