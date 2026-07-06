import { NextResponse } from "next/server";
import { generateMarketingReport } from "@/lib/ai/generate-report";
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
    const report = await generateMarketingReport(parsed.data.projectId);

    if (!report) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    return NextResponse.json({ report }, { status: 201 });
  } catch (error) {
    console.error("generate-report failed:", error);
    return NextResponse.json(
      { error: "Report generation failed" },
      { status: 500 }
    );
  }
}
