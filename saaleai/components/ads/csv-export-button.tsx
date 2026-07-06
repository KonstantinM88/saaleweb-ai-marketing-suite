"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

type CsvExportButtonProps = {
  campaignId: string;
};

export function CsvExportButton({ campaignId }: CsvExportButtonProps) {
  const t = useTranslations("project");

  function handleExport() {
    window.location.href = `/api/export/google-ads-csv?campaignId=${encodeURIComponent(campaignId)}`;
  }

  return (
    <Button variant="secondary" size="sm" onClick={handleExport}>
      {t("exportCsv")}
    </Button>
  );
}
