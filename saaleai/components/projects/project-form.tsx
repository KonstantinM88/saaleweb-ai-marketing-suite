"use client";

import { useActionState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { createProject, type ProjectFormState } from "@/lib/actions/projects";
import { projectLanguages } from "@/lib/validations/project";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";

const initialState: ProjectFormState = { error: null, fieldErrors: null };

function FieldError({ errors }: { errors?: string[] }) {
  if (!errors || errors.length === 0) return null;
  return <p className="mt-1 text-xs text-red-600">{errors[0]}</p>;
}

export function ProjectForm() {
  const t = useTranslations("projectForm");
  const locale = useLocale();
  const [state, formAction, pending] = useActionState(createProject, initialState);

  return (
    <Card>
      <CardContent className="py-6">
        <form action={formAction} className="grid gap-5">
          <input type="hidden" name="locale" value={locale} />

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="name">{t("name")} *</Label>
              <Input id="name" name="name" placeholder={t("namePlaceholder")} required />
              <FieldError errors={state.fieldErrors?.name} />
            </div>
            <div>
              <Label htmlFor="website">{t("website")}</Label>
              <Input id="website" name="website" type="url" placeholder="https://" />
              <FieldError errors={state.fieldErrors?.website} />
            </div>
            <div>
              <Label htmlFor="industry">{t("industry")}</Label>
              <Input id="industry" name="industry" placeholder={t("industryPlaceholder")} />
            </div>
            <div>
              <Label htmlFor="language">{t("language")}</Label>
              <Select id="language" name="language" defaultValue={locale}>
                {projectLanguages.map((code) => (
                  <option key={code} value={code}>
                    {code.toUpperCase()}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="city">{t("city")} *</Label>
              <Input id="city" name="city" placeholder={t("cityPlaceholder")} required />
              <FieldError errors={state.fieldErrors?.city} />
            </div>
            <div>
              <Label htmlFor="country">{t("country")}</Label>
              <Input id="country" name="country" placeholder={t("countryPlaceholder")} />
            </div>
            <div>
              <Label htmlFor="phone">{t("phone")}</Label>
              <Input id="phone" name="phone" type="tel" placeholder="+49 ..." />
            </div>
            <div>
              <Label htmlFor="email">{t("email")}</Label>
              <Input id="email" name="email" type="email" placeholder="info@example.com" />
              <FieldError errors={state.fieldErrors?.email} />
            </div>
          </div>

          <div>
            <Label htmlFor="services">{t("services")} *</Label>
            <Textarea
              id="services"
              name="services"
              placeholder={t("servicesPlaceholder")}
              required
            />
            <FieldError errors={state.fieldErrors?.services} />
          </div>

          <div>
            <Label htmlFor="advantages">{t("advantages")}</Label>
            <Textarea id="advantages" name="advantages" placeholder={t("advantagesPlaceholder")} />
          </div>

          <div className="sm:max-w-xs">
            <Label htmlFor="budget">{t("budget")}</Label>
            <Input id="budget" name="budget" placeholder={t("budgetPlaceholder")} />
          </div>

          {state.error === "validation" && (
            <p className="text-sm text-red-600">{t("error")}</p>
          )}

          <div>
            <Button type="submit" disabled={pending}>
              {pending ? t("submitting") : t("submit")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
