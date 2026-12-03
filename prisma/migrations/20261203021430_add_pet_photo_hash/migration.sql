-- AlterTable
ALTER TABLE "Pet" ADD COLUMN     "photoHash" TEXT;

-- CreateIndex
CREATE INDEX "Pet_photoHash_idx" ON "Pet"("photoHash");
