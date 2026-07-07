"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AddCompetitorFormProps = {
  projectId: string;
};

export function AddCompetitorForm({ projectId }: AddCompetitorFormProps) {
  const t = useTranslations("intelligence");
  const router = useRouter();
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd() {
    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/competitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, name, website }),
      });

      if (!response.ok) {
        const data: unknown = await response.json().catch(() => null);
        const message =
          data && typeof data === "object" && "message" in data &&
          typeof data.message === "string"
            ? data.message
            : t("addCompetitorFailed");
        setError(message);
        return;
      }

      setName("");
      setWebsite("");
      router.refresh();
    } catch {
      setError(t("addCompetitorFailed"));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-3 rounded-lg border border-line bg-white p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="competitor-name">{t("competitorName")}</Label>
          <Input
            id="competitor-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Friseur Konkurrent GmbH"
          />
        </div>
        <div>
          <Label htmlFor="competitor-website">{t("competitorWebsite")}</Label>
          <Input
            id="competitor-website"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
            placeholder="https://"
          />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Button size="sm" onClick={handleAdd} disabled={pending || name.trim().length < 2}>
          {pending ? t("addingCompetitor") : t("addCompetitor")}
        </Button>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    </div>
  );
}
