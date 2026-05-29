import { describe, expect, it } from "vitest";
import { connectionOk } from "@/lib/routing/filters";
import { basePlan, leg } from "@/tests/unit/testUtils";

describe("connection_ok", () => {
  const first = leg({
    id: "a",
    origin: "RIX",
    destination: "MXP",
    departureAt: "2026-07-21T08:00:00.000Z",
    arrivalAt: "2026-07-21T10:00:00.000Z"
  });

  it("rejects too-short self-transfer gaps", () => {
    const second = leg({
      id: "b",
      origin: "MXP",
      destination: "NCE",
      departureAt: "2026-07-21T12:00:00.000Z",
      arrivalAt: "2026-07-21T13:00:00.000Z"
    });

    expect(connectionOk(first, second, basePlan)).toBe(false);
  });

  it("accepts valid self-transfer gaps", () => {
    const second = leg({
      id: "b",
      origin: "MXP",
      destination: "NCE",
      departureAt: "2026-07-21T14:00:00.000Z",
      arrivalAt: "2026-07-21T15:00:00.000Z"
    });

    expect(connectionOk(first, second, basePlan)).toBe(true);
  });

  it("rejects too-long self-transfer gaps", () => {
    const second = leg({
      id: "b",
      origin: "MXP",
      destination: "NCE",
      departureAt: "2026-07-23T00:30:00.000Z",
      arrivalAt: "2026-07-23T01:30:00.000Z"
    });

    expect(connectionOk(first, second, basePlan)).toBe(false);
  });
});
