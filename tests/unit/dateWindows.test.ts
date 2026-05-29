import { describe, expect, it } from "vitest";
import { addDays, generateCandidateDates, generateDateRange } from "@/lib/routing/dateWindows";
import { basePlan } from "@/tests/unit/testUtils";

describe("date window generation", () => {
  it("generates inclusive date ranges", () => {
    expect(generateDateRange("2026-07-21", "2026-07-24")).toEqual([
      "2026-07-21",
      "2026-07-22",
      "2026-07-23",
      "2026-07-24"
    ]);
  });

  it("starts candidate dates one day before the arrival window and ends on latest return date", () => {
    const dates = generateCandidateDates(basePlan);

    expect(dates[0]).toBe("2026-07-20");
    expect(dates.at(-1)).toBe("2026-08-01");
    expect(dates).toHaveLength(13);
  });

  it("adds days in UTC without local timezone drift", () => {
    expect(addDays("2026-07-21", -1)).toBe("2026-07-20");
  });
});
