import { describe, expect, it } from "vitest";
import { parseModelRoutePlanOrFallback } from "@/lib/openai/routePlanner";
import type { PlanRoutesRequest } from "@/lib/routing/types";

const input: PlanRoutesRequest = {
  origin: "RIX",
  destinationAirports: ["NCE", "MRS"],
  arrivalDateStart: "2026-07-21",
  arrivalDateEnd: "2026-07-24",
  latestReturnDate: "2026-08-01",
  minTripDays: 6,
  transferAirports: [],
  maxTransferHours: 36,
  minSelfTransferHours: 3,
  adults: 1,
  currency: "EUR"
};

describe("route planner fallback", () => {
  it("falls back when GPT output is invalid", () => {
    const plan = parseModelRoutePlanOrFallback(input, "{not-json");

    expect(plan.origin).toBe("RIX");
    expect(plan.transferAirports.length).toBeGreaterThan(0);
    expect(plan.reasoningSummary).toContain("invalid");
  });
});
