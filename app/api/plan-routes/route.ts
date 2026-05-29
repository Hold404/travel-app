import { NextResponse } from "next/server";
import { planRouteSearch } from "@/lib/openai/routePlanner";
import { planRoutesRequestSchema } from "@/lib/routing/types";
import { checkRateLimit, rateLimitKeyFromRequest } from "@/lib/security/rateLimit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (
    !checkRateLimit({
      key: `plan:${rateLimitKeyFromRequest(request)}`,
      limit: 30,
      windowMs: 60_000
    })
  ) {
    return NextResponse.json({ error: "Too many route-planning requests. Try again shortly." }, { status: 429 });
  }

  const payload = (await request.json().catch(() => null)) as unknown;
  const parsed = planRoutesRequestSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid route planning request.", details: parsed.error.flatten() }, { status: 400 });
  }

  const plan = await planRouteSearch(parsed.data);
  return NextResponse.json({ plan });
}
