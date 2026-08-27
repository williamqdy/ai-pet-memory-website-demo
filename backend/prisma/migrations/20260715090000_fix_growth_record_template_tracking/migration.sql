-- AlterTable
ALTER TABLE "GrowthRecord" ADD COLUMN "templateKey" TEXT;

-- Backfill only the two explicit legacy example conversions. Do not infer a
-- template from record content, because ordinary records can share the same
-- type, title, or note.
UPDATE "GrowthRecord"
SET "templateKey" = CASE "clientRequestId"
  WHEN '0c80d7e9-2d13-4f82-8507-000000000009' THEN 'vaccine-default-example'
  WHEN '0c80d7e9-2d13-4f82-8507-000000000010' THEN 'deworm-default-example'
END
WHERE "clientRequestId" IN (
  '0c80d7e9-2d13-4f82-8507-000000000009',
  '0c80d7e9-2d13-4f82-8507-000000000010'
);
