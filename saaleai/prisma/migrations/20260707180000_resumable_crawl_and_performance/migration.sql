-- CreateTable
CREATE TABLE "CrawlJob" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'running',
    "startUrl" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "robotsText" TEXT,
    "queue" JSONB NOT NULL,
    "enqueued" JSONB NOT NULL,
    "pagesDone" INTEGER NOT NULL DEFAULT 0,
    "pagesFailed" INTEGER NOT NULL DEFAULT 0,
    "blockedByRobots" INTEGER NOT NULL DEFAULT 0,
    "maxPagesReached" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CrawlJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CrawlJob_projectId_key" ON "CrawlJob"("projectId");

-- AddForeignKey
ALTER TABLE "CrawlJob" ADD CONSTRAINT "CrawlJob_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "CompetitorSnapshot" ADD COLUMN "crawl" JSONB;
