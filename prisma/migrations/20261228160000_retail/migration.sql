CREATE TABLE "retail_entries" (
  "merchant_id" TEXT NOT NULL, "key" TEXT NOT NULL, "kind" TEXT NOT NULL,
  "payload" TEXT NOT NULL, "author" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("merchant_id","key")
);
CREATE INDEX "retail_entries_merchant_id_created_at_idx" ON "retail_entries" ("merchant_id","created_at");
