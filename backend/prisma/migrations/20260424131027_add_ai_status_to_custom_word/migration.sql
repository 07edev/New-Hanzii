-- AlterTable
ALTER TABLE "CustomWord" ADD COLUMN     "aiStatus" TEXT NOT NULL DEFAULT 'pending',
ADD COLUMN     "dictWordId" TEXT;
