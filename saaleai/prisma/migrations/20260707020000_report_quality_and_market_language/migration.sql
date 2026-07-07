-- AlterTable
ALTER TABLE "Project" ADD COLUMN "marketLanguage" TEXT NOT NULL DEFAULT 'de';

-- AlterTable
ALTER TABLE "Report" ADD COLUMN "qualityScore" INTEGER;
