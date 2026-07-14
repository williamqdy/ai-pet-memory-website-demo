-- AlterTable
ALTER TABLE "Pet" ADD COLUMN     "timelineSeededAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "TimelineEvent" (
    "id" TEXT NOT NULL,
    "petId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "note" TEXT,
    "status" "PetStatus" NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "uploadedFileId" TEXT,
    "clientRequestId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TimelineEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TimelineEvent_petId_status_date_idx" ON "TimelineEvent"("petId", "status", "date");

-- CreateIndex
CREATE INDEX "TimelineEvent_uploadedFileId_idx" ON "TimelineEvent"("uploadedFileId");

-- CreateIndex
CREATE UNIQUE INDEX "TimelineEvent_petId_clientRequestId_key" ON "TimelineEvent"("petId", "clientRequestId");

-- AddForeignKey
ALTER TABLE "TimelineEvent" ADD CONSTRAINT "TimelineEvent_petId_fkey" FOREIGN KEY ("petId") REFERENCES "Pet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimelineEvent" ADD CONSTRAINT "TimelineEvent_uploadedFileId_fkey" FOREIGN KEY ("uploadedFileId") REFERENCES "UploadedFile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
