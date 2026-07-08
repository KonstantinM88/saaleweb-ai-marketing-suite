-- CreateTable
CREATE TABLE "CompetitorCrawlJob" (
    "id" TEXT NOT NULL,
    "competitorId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'running',
    "startUrl" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "robotsText" TEXT,
    "queue" JSONB NOT NULL,
    "enqueued" JSONB NOT NULL,
    "pagesDone" INTEGER NOT NULL DEFAULT 0,
    "pagesFailed" INTEGER NOT NULL DEFAULT 0,
    "pagesWithIssues" INTEGER NOT NULL DEFAULT 0,
    "totalWords" INTEGER NOT NULL DEFAULT 0,
    "blockedByRobots" INTEGER NOT NULL DEFAULT 0,
    "maxPagesReached" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompetitorCrawlJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CompetitorCrawlJob_competitorId_key" ON "CompetitorCrawlJob"("competitorId");

-- AddForeignKey
ALTER TABLE "CompetitorCrawlJob" ADD CONSTRAINT "CompetitorCrawlJob_competitorId_fkey" FOREIGN KEY ("competitorId") REFERENCES "Competitor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
