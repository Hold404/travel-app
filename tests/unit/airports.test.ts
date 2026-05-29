import { describe, expect, it } from "vitest";
import { normalizeAirportList, sanitizeTransferAirports } from "@/lib/airports/whitelist";

describe("airport whitelist", () => {
  it("deduplicates and uppercases IATA codes", () => {
    expect(normalizeAirportList("mxp, MXP ber; vie")).toEqual(["MXP", "BER", "VIE"]);
  });

  it("excludes absurd non-European, origin, and destination airports", () => {
    expect(sanitizeTransferAirports(["JFK", "DOH", "MXP", "RIX", "NCE"], "RIX", ["NCE"])).toEqual(["MXP"]);
  });
});
