import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const addCompetitorSchema = z.object({
  projectId: z.string().min(1),
  name: z.string().trim().min(2),
  website: z.union([z.url(), z.literal("")]).optional(),
  city: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: true, message: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = addCompetitorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: true, message: "Invalid competitor data (name min 2 chars, website must be a URL)" },
      { status: 400 }
    );
  }

  const project = await prisma.project.findUnique({
    where: { id: parsed.data.projectId },
  });
  if (!project) {
    return NextResponse.json({ error: true, message: "Project not found" }, { status: 400 });
  }

  const competitor = await prisma.competitor.create({
    data: {
      projectId: project.id,
      name: parsed.data.name,
      website: parsed.data.website || null,
      city: parsed.data.city || null,
      notes: parsed.data.notes || null,
    },
  });

  return NextResponse.json({ competitor }, { status: 201 });
}
