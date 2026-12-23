-- AlterTable
ALTER TABLE "Project" ADD COLUMN "screenshots" TEXT[] DEFAULT ARRAY[]::TEXT[];
