import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

const API_KEY_ENV = "SAALEAI_API_KEY";

function readRequestApiKey(request: Request): string | null {
  const authorization = request.headers.get("authorization")?.trim();
  const bearer = authorization?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  if (bearer) return bearer;

  return request.headers.get("x-saaleai-api-key")?.trim() || null;
}

function safeEqual(actual: string, expected: string): boolean {
  const actualBuffer = Buffer.from(actual);
  const expectedBuffer = Buffer.from(expected);

  if (actualBuffer.length !== expectedBuffer.length) return false;

  return timingSafeEqual(actualBuffer, expectedBuffer);
}

export function requireApiKey(request: Request): NextResponse | null {
  const expected = process.env[API_KEY_ENV]?.trim();

  if (!expected) {
    return NextResponse.json(
      {
        error: true,
        code: "API_NOT_CONFIGURED",
        message: `${API_KEY_ENV} is not configured on this deployment.`,
      },
      { status: 503 }
    );
  }

  const actual = readRequestApiKey(request);

  if (!actual || !safeEqual(actual, expected)) {
    return NextResponse.json(
      {
        error: true,
        code: "UNAUTHORIZED",
        message: "Missing or invalid API key.",
      },
      { status: 401 }
    );
  }

  return null;
}
