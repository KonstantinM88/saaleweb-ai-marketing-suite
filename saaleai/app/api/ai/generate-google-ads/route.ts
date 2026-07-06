import { NextResponse } from "next/server";
import { generateGoogleAdsStructure } from "@/lib/ai/generate-google-ads";
import { generateRequestSchema } from "@/lib/validations/ads";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = generateRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "projectId is required" },
      { status: 400 }
    );
  }

  try {
    const campaign = await generateGoogleAdsStructure(parsed.data.projectId);

    if (!campaign) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    return NextResponse.json({ campaign }, { status: 201 });
  } catch (error) {
    console.error("generate-google-ads failed:", error);
    return NextResponse.json(
      { error: "Google Ads generation failed" },
      { status: 500 }
    );
  }
}
