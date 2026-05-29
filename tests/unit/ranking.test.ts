import { describe, expect, it } from "vitest";
import { rankTrips } from "@/lib/routing/rankTrips";
import type { TripResult } from "@/lib/routing/types";
import { basePlan, leg } from "@/tests/unit/testUtils";
import { buildDirectOutboundCandidates, buildDirectReturnCandidates, buildSelfTransferOutboundCandidates } from "@/lib/routing/buildCandidates";
import { composeFullTrips } from "@/lib/routing/composeTrips";

describe("ranking", () => {
  function trip(overrides: Partial<TripResult>): TripResult {
    const outbound = buildDirectOutboundCandidates(
      [
        leg({
          id: `out-${overrides.id ?? "x"}`,
          origin: "RIX",
          destination: "NCE",
          departureAt: "2026-07-22T07:00:00.000Z",
          arrivalAt: "2026-07-22T10:00:00.000Z",
          priceAmount: 100
        })
      ],
      basePlan
    )[0]!;
    const returnCandidate = buildDirectReturnCandidates(
      [
        leg({
          id: `ret-${overrides.id ?? "x"}`,
          origin: "NCE",
          destination: "RIX",
          departureAt: "2026-07-30T12:00:00.000Z",
          arrivalAt: overrides.return?.arrivalAt ?? "2026-07-30T16:00:00.000Z",
          priceAmount: 100
        })
      ],
      basePlan
    )[0]!;

    return {
      ...composeFullTrips([outbound], [returnCandidate], basePlan)[0]!,
      ...overrides
    };
  }

  it("sorts by raw total price", () => {
    const ranked = rankTrips([
      trip({ id: "expensive", totalPrice: 400 }),
      trip({ id: "cheap", totalPrice: 250 })
    ]);

    expect(ranked[0]?.id).toBe("cheap");
    expect(ranked[0]?.rank).toBe(1);
  });

  it("uses fewer total legs as a secondary sort", () => {
    const ranked = rankTrips([
      trip({ id: "four-legs", totalPrice: 300, totalLegs: 4 }),
      trip({ id: "two-legs", totalPrice: 300, totalLegs: 2 })
    ]);

    expect(ranked[0]?.id).toBe("two-legs");
  });

  it("keeps direct first when direct is cheaper", () => {
    const directOutbound = buildDirectOutboundCandidates(
      [
        leg({
          id: "direct-out",
          origin: "RIX",
          destination: "NCE",
          departureAt: "2026-07-22T07:00:00.000Z",
          arrivalAt: "2026-07-22T10:00:00.000Z",
          priceAmount: 100
        })
      ],
      basePlan
    );
    const selfOutbound = buildSelfTransferOutboundCandidates(
      [
        leg({
          id: "self-1",
          origin: "RIX",
          destination: "MXP",
          departureAt: "2026-07-21T18:00:00.000Z",
          arrivalAt: "2026-07-21T20:00:00.000Z",
          priceAmount: 120
        }),
        leg({
          id: "self-2",
          origin: "MXP",
          destination: "NCE",
          departureAt: "2026-07-22T08:00:00.000Z",
          arrivalAt: "2026-07-22T09:00:00.000Z",
          priceAmount: 120
        })
      ],
      basePlan
    );
    const returns = buildDirectReturnCandidates(
      [
        leg({
          id: "ret",
          origin: "NCE",
          destination: "RIX",
          departureAt: "2026-07-30T12:00:00.000Z",
          arrivalAt: "2026-07-30T16:00:00.000Z",
          priceAmount: 100
        })
      ],
      basePlan
    );

    expect(rankTrips(composeFullTrips([...directOutbound, ...selfOutbound], returns, basePlan))[0]?.routeType).toBe("direct");
  });

  it("keeps self-transfer first when self-transfer is cheaper", () => {
    const directOutbound = buildDirectOutboundCandidates(
      [
        leg({
          id: "direct-out",
          origin: "RIX",
          destination: "NCE",
          departureAt: "2026-07-22T07:00:00.000Z",
          arrivalAt: "2026-07-22T10:00:00.000Z",
          priceAmount: 220
        })
      ],
      basePlan
    );
    const selfOutbound = buildSelfTransferOutboundCandidates(
      [
        leg({
          id: "self-1",
          origin: "RIX",
          destination: "MXP",
          departureAt: "2026-07-21T18:00:00.000Z",
          arrivalAt: "2026-07-21T20:00:00.000Z",
          priceAmount: 50
        }),
        leg({
          id: "self-2",
          origin: "MXP",
          destination: "NCE",
          departureAt: "2026-07-22T08:00:00.000Z",
          arrivalAt: "2026-07-22T09:00:00.000Z",
          priceAmount: 40
        })
      ],
      basePlan
    );
    const returns = buildDirectReturnCandidates(
      [
        leg({
          id: "ret",
          origin: "NCE",
          destination: "RIX",
          departureAt: "2026-07-30T12:00:00.000Z",
          arrivalAt: "2026-07-30T16:00:00.000Z",
          priceAmount: 100
        })
      ],
      basePlan
    );

    expect(rankTrips(composeFullTrips([...directOutbound, ...selfOutbound], returns, basePlan))[0]?.hasSelfTransfer).toBe(true);
  });
});
