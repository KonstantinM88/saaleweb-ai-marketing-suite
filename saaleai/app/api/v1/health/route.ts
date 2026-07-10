import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    ok: true,
    service: "saaleai-marketing-suite",
    apiVersion: "v1",
    timestamp: new Date().toISOString(),
  });
}
