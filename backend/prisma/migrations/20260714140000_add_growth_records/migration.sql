-- CreateTable
CREATE TABLE "GrowthRecord" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "petId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "recordDate" DATE NOT NULL,
    "nextReminder" DATE,
    "location" TEXT,
    "note" TEXT,
    "completed" BOOLEAN NOT NULL DEFAULT true,
    "status" "PetStatus" NOT NULL,
    "clientRequestId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GrowthRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GrowthRecord_petId_clientRequestId_key" ON "GrowthRecord"("petId", "clientRequestId");

-- CreateIndex
CREATE INDEX "GrowthRecord_userId_idx" ON "GrowthRecord"("userId");

-- CreateIndex
CREATE INDEX "GrowthRecord_petId_idx" ON "GrowthRecord"("petId");

-- CreateIndex
CREATE INDEX "GrowthRecord_petId_recordDate_idx" ON "GrowthRecord"("petId", "recordDate");

-- CreateIndex
CREATE INDEX "GrowthRecord_userId_createdAt_idx" ON "GrowthRecord"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "GrowthRecord_type_idx" ON "GrowthRecord"("type");

-- CreateIndex
CREATE INDEX "GrowthRecord_petId_status_recordDate_idx" ON "GrowthRecord"("petId", "status", "recordDate");

-- AddForeignKey
ALTER TABLE "GrowthRecord" ADD CONSTRAINT "GrowthRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrowthRecord" ADD CONSTRAINT "GrowthRecord_petId_fkey" FOREIGN KEY ("petId") REFERENCES "Pet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
