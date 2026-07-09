"use client";

import { useActionState, useEffect, useMemo, useRef } from "react";
import type { FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  createProject,
  updateProject,
  type ProjectFormState,
  type ProjectFormValues,
} from "@/lib/actions/projects";
import { projectLanguages } from "@/lib/validations/project";
import {
  getProjectCountryLabel,
  normalizeProjectCountry,
  projectCountries,
} from "@/lib/projects/countries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

const emptyProjectFormValues: ProjectFormValues = {
  name: "",
  website: "",
  industry: "",
  city: "",
  country: "DE",
  phone: "",
  email: "",
  services: "",
  advantages: "",
  budget: "",
  language: "ru",
  marketLanguage: "de",
};

const initialState: ProjectFormState = {
  error: null,
  fieldErrors: null,
  values: emptyProjectFormValues,
};

function normalizeLanguage(language: string) {
  return projectLanguages.includes(language as (typeof projectLanguages)[number])
    ? language
    : "ru";
}

function getDefaultValues(locale: string): ProjectFormValues {
  return {
    ...emptyProjectFormValues,
    language: normalizeLanguage(locale),
  };
}

function mergeDraftValues(
  defaultValues: ProjectFormValues,
  draftValues: Partial<ProjectFormValues>
) {
  return {
    ...defaultValues,
    ...draftValues,
    country: normalizeProjectCountry(
      draftValues.country ?? defaultValues.country
    ),
    language: normalizeLanguage(
      String(draftValues.language ?? defaultValues.language)
    ),
    marketLanguage: normalizeLanguage(
      String(draftValues.marketLanguage ?? defaultValues.marketLanguage)
    ),
  };
}

function readStoredDraft(draftKey: string, defaultValues: ProjectFormValues) {
  if (typeof window === "undefined") return defaultValues;

  const savedDraft = window.sessionStorage.getItem(draftKey);
  if (!savedDraft) return defaultValues;

  try {
    const parsedDraft = JSON.parse(savedDraft) as Partial<ProjectFormValues>;
    return mergeDraftValues(defaultValues, parsedDraft);
  } catch {
    window.sessionStorage.removeItem(draftKey);
    return defaultValues;
  }
}

function writeStoredDraft(draftKey: string, values: ProjectFormValues) {
  window.sessionStorage.setItem(draftKey, JSON.stringify(values));
}

function clearStoredDraft(draftKey: string) {
  window.sessionStorage.removeItem(draftKey);
}

function readValuesFromForm(form: HTMLFormElement): ProjectFormValues {
  const formData = new FormData(form);

  return {
    name: String(formData.get("name") ?? ""),
    website: String(formData.get("website") ?? ""),
    industry: String(formData.get("industry") ?? ""),
    city: String(formData.get("city") ?? ""),
    country: normalizeProjectCountry(formData.get("country")),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    services: String(formData.get("services") ?? ""),
    advantages: String(formData.get("advantages") ?? ""),
    budget: String(formData.get("budget") ?? ""),
    language: String(formData.get("language") ?? "ru"),
    marketLanguage: String(formData.get("marketLanguage") ?? "de"),
  };
}

function applyValuesToForm(form: HTMLFormElement, values: ProjectFormValues) {
  Object.entries(values).forEach(([name, value]) => {
    const field = form.elements.namedItem(name);

    if (
      field instanceof HTMLInputElement ||
      field instanceof HTMLTextAreaElement ||
      field instanceof HTMLSelectElement
    ) {
      field.value = value;
    }
  });
}

function FieldError({ errors }: { errors?: string[] }) {
  if (!errors || errors.length === 0) return null;
  return <p className="mt-1 text-xs text-red-600">{errors[0]}</p>;
}

export type ProjectFormProps = {
  /** When set, the form edits an existing project instead of creating one. */
  project?: { id: string } & ProjectFormValues;
};

export function ProjectForm({ project }: ProjectFormProps) {
  const t = useTranslations("projectForm");
  const locale = useLocale();
  const isEdit = project !== undefined;
  const draftKey = useMemo(
    () =>
      isEdit
        ? `saaleai:project-form:edit:${project.id}`
        : `saaleai:project-form:${locale}`,
    [isEdit, project, locale]
  );
  const defaultValues = useMemo(
    () =>
      isEdit
        ? mergeDraftValues(getDefaultValues(locale), project)
        : getDefaultValues(locale),
    [isEdit, project, locale]
  );
  const action = useMemo(
    () => (isEdit ? updateProject.bind(null, project.id) : createProject),
    [isEdit, project]
  );
  const [state, formAction, pending] = useActionState(action, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const validSubmitStartedRef = useRef(false);

  function persistCurrentForm() {
    if (!formRef.current) return;
    writeStoredDraft(draftKey, readValuesFromForm(formRef.current));
  }

  useEffect(() => {
    return () => {
      if (validSubmitStartedRef.current) {
        clearStoredDraft(draftKey);
      }
    };
  }, [draftKey]);

  useEffect(() => {
    if (state.error === "validation") {
      validSubmitStartedRef.current = false;
    }
  }, [state.error]);

  useEffect(() => {
    if (!formRef.current) return;

    const values =
      state.error === "validation"
        ? mergeDraftValues(defaultValues, state.values)
        : readStoredDraft(draftKey, defaultValues);

    applyValuesToForm(formRef.current, values);
    writeStoredDraft(draftKey, values);
  }, [defaultValues, draftKey, state.error, state.values]);

  useEffect(() => {
    function persistBeforeNavigation() {
      persistCurrentForm();
    }

    function persistWhenHidden() {
      if (document.visibilityState === "hidden") {
        persistCurrentForm();
      }
    }

    window.addEventListener("pagehide", persistBeforeNavigation);
    document.addEventListener("visibilitychange", persistWhenHidden);

    return () => {
      window.removeEventListener("pagehide", persistBeforeNavigation);
      document.removeEventListener("visibilitychange", persistWhenHidden);
    };
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    persistCurrentForm();

    if (event.currentTarget.checkValidity()) {
      validSubmitStartedRef.current = true;
    }
  }

  return (
    <Card>
      <CardContent className="py-6">
        <form
          ref={formRef}
          action={formAction}
          onInput={persistCurrentForm}
          onChange={persistCurrentForm}
          onSubmit={handleSubmit}
          className="grid gap-5"
        >
          <input type="hidden" name="locale" value={locale} />

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="name">{t("name")} *</Label>
              <Input
                id="name"
                name="name"
                placeholder={t("namePlaceholder")}
                required
                minLength={2}
                autoComplete="organization"
              />
              <FieldError errors={state.fieldErrors?.name} />
            </div>
            <div>
              <Label htmlFor="website">{t("website")}</Label>
              <Input
                id="website"
                name="website"
                type="url"
                placeholder="https://"
                autoComplete="url"
              />
              <FieldError errors={state.fieldErrors?.website} />
            </div>
            <div>
              <Label htmlFor="industry">{t("industry")}</Label>
              <Input
                id="industry"
                name="industry"
                placeholder={t("industryPlaceholder")}
              />
            </div>
            <div>
              <Label htmlFor="language">{t("language")}</Label>
              <Select id="language" name="language" defaultValue={defaultValues.language}>
                {projectLanguages.map((code) => (
                  <option key={code} value={code}>
                    {code.toUpperCase()}
                  </option>
                ))}
              </Select>
              <p className="mt-1 text-[11px] text-ink-400">{t("languageHint")}</p>
            </div>
            <div>
              <Label htmlFor="marketLanguage">{t("marketLanguage")}</Label>
              <Select
                id="marketLanguage"
                name="marketLanguage"
                defaultValue={defaultValues.marketLanguage}
              >
                {projectLanguages.map((code) => (
                  <option key={code} value={code}>
                    {code.toUpperCase()}
                  </option>
                ))}
              </Select>
              <p className="mt-1 text-[11px] text-ink-400">
                {t("marketLanguageHint")}
              </p>
            </div>
            <div>
              <Label htmlFor="city">{t("city")} *</Label>
              <Input
                id="city"
                name="city"
                placeholder={t("cityPlaceholder")}
                required
                autoComplete="address-level2"
              />
              <FieldError errors={state.fieldErrors?.city} />
            </div>
            <div>
              <Label htmlFor="country">{t("country")}</Label>
              <Select
                id="country"
                name="country"
                defaultValue={defaultValues.country}
                autoComplete="country-name"
              >
                {projectCountries.map((country) => (
                  <option key={country} value={country}>
                    {getProjectCountryLabel(country, locale)}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="phone">{t("phone")}</Label>
              <Input
                id="phone"
                name="phone"
                type="tel"
                placeholder="+49 ..."
                autoComplete="tel"
              />
            </div>
            <div>
              <Label htmlFor="email">{t("email")}</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="info@example.com"
                autoComplete="email"
              />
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
            <Textarea
              id="advantages"
              name="advantages"
              placeholder={t("advantagesPlaceholder")}
            />
          </div>

          <div className="sm:max-w-xs">
            <Label htmlFor="budget">{t("budget")}</Label>
            <Input id="budget" name="budget" placeholder={t("budgetPlaceholder")} />
          </div>

          {state.error === "validation" && (
            <p className="text-sm text-red-600">{t("error")}</p>
          )}
          {state.error === "notFound" && (
            <p className="text-sm text-red-600">{t("notFoundError")}</p>
          )}

          <div>
            <Button type="submit" disabled={pending} className="gap-2">
              {pending && <Spinner />}
              {pending
                ? isEdit
                  ? t("submittingEdit")
                  : t("submitting")
                : isEdit
                  ? t("submitEdit")
                  : t("submit")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
