-- CreateTable
CREATE TABLE "GrowthRecordExampleState" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "petId" TEXT NOT NULL,
    "templateKey" TEXT NOT NULL,
    "handledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GrowthRecordExampleState_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GrowthRecordExampleState_petId_templateKey_key" ON "GrowthRecordExampleState"("petId", "templateKey");

-- CreateIndex
CREATE INDEX "GrowthRecordExampleState_userId_idx" ON "GrowthRecordExampleState"("userId");

-- CreateIndex
CREATE INDEX "GrowthRecordExampleState_petId_idx" ON "GrowthRecordExampleState"("petId");

-- AddForeignKey
ALTER TABLE "GrowthRecordExampleState" ADD CONSTRAINT "GrowthRecordExampleState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrowthRecordExampleState" ADD CONSTRAINT "GrowthRecordExampleState_petId_fkey" FOREIGN KEY ("petId") REFERENCES "Pet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill only records already carrying one of the two explicit example keys.
-- Do not infer state from record type, title, description, or note.
INSERT INTO "GrowthRecordExampleState" (
    "id",
    "userId",
    "petId",
    "templateKey",
    "handledAt",
    "createdAt"
)
SELECT DISTINCT ON ("petId", "templateKey")
    'growth-example-state-' || md5("petId" || ':' || "templateKey"),
    "userId",
    "petId",
    "templateKey",
    "createdAt",
    "createdAt"
FROM "GrowthRecord"
WHERE "templateKey" IN ('vaccine-default-example', 'deworm-default-example')
ORDER BY "petId", "templateKey", "createdAt" ASC, "id" ASC
ON CONFLICT ("petId", "templateKey") DO NOTHING;
