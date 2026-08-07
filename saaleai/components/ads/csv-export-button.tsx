"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

type CsvExportButtonProps = {
  campaignId: string;
  /**
   * Already-translated warnings shown before export
   * (low quality score, exceeded limits, missing finalUrl).
   * Export is still allowed after confirmation.
   */
  warnings?: string[];
};

export function CsvExportButton({ campaignId, warnings = [] }: CsvExportButtonProps) {
  const t = useTranslations("project");

  function handleExport() {
    if (warnings.length > 0) {
      const proceed = window.confirm(
        `${t("exportWarningTitle")}\n\n— ${warnings.join("\n— ")}\n\n${t("exportWarningQuestion")}`
      );
      if (!proceed) return;
    }

    const downloadLink = document.createElement("a");
    downloadLink.href = `/api/export/google-ads-csv?campaignId=${encodeURIComponent(campaignId)}`;
    downloadLink.download = "";
    downloadLink.click();
  }

  return (
    <Button variant="secondary" size="sm" onClick={handleExport}>
      {t("exportCsv")}
      {warnings.length > 0 ? " !" : ""}
    </Button>
  );
}
