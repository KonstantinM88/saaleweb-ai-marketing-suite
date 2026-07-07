import type { Project } from "@prisma/client";
import type { CampaignWithRelations } from "@/types/ads";
import type { ReportSummary } from "@/types/report";

export type { Project };

export type ProjectWithCounts = Project & {
  _count: {
    reports: number;
    adsCampaigns: number;
  };
};

export type ProjectWithRelations = Project & {
  reports: ReportSummary[];
  adsCampaigns: CampaignWithRelations[];
};
