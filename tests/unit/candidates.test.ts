import { describe, expect, it } from "vitest";
import {
  buildDirectOutboundCandidates,
  buildDirectReturnCandidates,
  buildSelfTransferOutboundCandidates,
  buildSelfTransferReturnCandidates
} from "@/lib/routing/buildCandidates";
import { composeFullTrips } from "@/lib/routing/composeTrips";
import { basePlan, leg } from "@/tests/unit/testUtils";

describe("candidate generation and composition", () => {
  it("builds direct outbound candidates inside the arrival window", () => {
    const candidates = buildDirectOutboundCandidates(
      [
        leg({
          id: "direct-in",
          origin: "RIX",
          destination: "NCE",
          departureAt: "2026-07-22T07:00:00.000Z",
          arrivalAt: "2026-07-22T10:00:00.000Z"
        }),
        leg({
          id: "direct-out",
          origin: "RIX",
          destination: "NCE",
          departureAt: "2026-07-25T07:00:00.000Z",
          arrivalAt: "2026-07-25T10:00:00.000Z"
        })
      ],
      basePlan
    );

    expect(candidates).toHaveLength(1);
    expect(candidates[0]?.id).toContain("direct-in");
  });

  it("builds self-transfer outbound candidates with valid timing", () => {
    const candidates = buildSelfTransferOutboundCandidates(
      [
        leg({
          id: "out-1",
          origin: "RIX",
          destination: "MXP",
          departureAt: "2026-07-21T18:00:00.000Z",
          arrivalAt: "2026-07-21T20:00:00.000Z",
          priceAmount: 50
        }),
        leg({
          id: "out-2",
          origin: "MXP",
          destination: "NCE",
          departureAt: "2026-07-22T08:00:00.000Z",
          arrivalAt: "2026-07-22T09:00:00.000Z",
          priceAmount: 40
        })
      ],
      basePlan
    );

    expect(candidates).toHaveLength(1);
    expect(candidates[0]?.priceAmount).toBe(90);
  });

  it("builds direct return candidates before the latest return date", () => {
    const candidates = buildDirectReturnCandidates(
      [
        leg({
          id: "ret-in",
          origin: "NCE",
          destination: "RIX",
          departureAt: "2026-07-30T13:00:00.000Z",
          arrivalAt: "2026-07-30T17:00:00.000Z"
        }),
        leg({
          id: "ret-out",
          origin: "NCE",
          destination: "RIX",
          departureAt: "2026-08-02T13:00:00.000Z",
          arrivalAt: "2026-08-02T17:00:00.000Z"
        })
      ],
      basePlan
    );

    expect(candidates).toHaveLength(1);
    expect(candidates[0]?.id).toContain("ret-in");
  });

  it("builds self-transfer return candidates with valid timing", () => {
    const candidates = buildSelfTransferReturnCandidates(
      [
        leg({
          id: "ret-1",
          origin: "NCE",
          destination: "BER",
          departureAt: "2026-07-29T10:00:00.000Z",
          arrivalAt: "2026-07-29T12:00:00.000Z",
          priceAmount: 55
        }),
        leg({
          id: "ret-2",
          origin: "BER",
          destination: "RIX",
          departureAt: "2026-07-29T17:00:00.000Z",
          arrivalAt: "2026-07-29T20:00:00.000Z",
          priceAmount: 65
        })
      ],
      basePlan
    );

    expect(candidates).toHaveLength(1);
    expect(candidates[0]?.priceAmount).toBe(120);
  });

  it("composes open-jaw trips when arrival and return airports differ", () => {
    const outbound = buildDirectOutboundCandidates(
      [
        leg({
          id: "out",
          origin: "RIX",
          destination: "NCE",
          departureAt: "2026-07-22T07:00:00.000Z",
          arrivalAt: "2026-07-22T10:00:00.000Z"
        })
      ],
      basePlan
    );
    const returns = buildDirectReturnCandidates(
      [
        leg({
          id: "ret",
          origin: "MRS",
          destination: "RIX",
          departureAt: "2026-07-29T12:00:00.000Z",
          arrivalAt: "2026-07-29T16:00:00.000Z"
        })
      ],
      basePlan
    );

    const trips = composeFullTrips(outbound, returns, basePlan);

    expect(trips).toHaveLength(1);
    expect(trips[0]?.isOpenJaw).toBe(true);
    expect(trips[0]?.routeType).toBe("open-jaw");
  });

  it("filters trips that fail minimum trip days", () => {
    const outbound = buildDirectOutboundCandidates(
      [
        leg({
          id: "out",
          origin: "RIX",
          destination: "NCE",
          departureAt: "2026-07-22T07:00:00.000Z",
          arrivalAt: "2026-07-22T10:00:00.000Z"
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
          departureAt: "2026-07-27T09:00:00.000Z",
          arrivalAt: "2026-07-27T13:00:00.000Z"
        })
      ],
      basePlan
    );

    expect(composeFullTrips(outbound, returns, basePlan)).toHaveLength(0);
  });

  it("filters trips that arrive back after latest return date", () => {
    const outbound = buildDirectOutboundCandidates(
      [
        leg({
          id: "out",
          origin: "RIX",
          destination: "NCE",
          departureAt: "2026-07-22T07:00:00.000Z",
          arrivalAt: "2026-07-22T10:00:00.000Z"
        })
      ],
      basePlan
    );
    const returns = [
      {
        ...buildDirectReturnCandidates(
          [
            leg({
              id: "ret",
              origin: "NCE",
              destination: "RIX",
              departureAt: "2026-08-01T21:00:00.000Z",
              arrivalAt: "2026-08-01T23:00:00.000Z"
            })
          ],
          basePlan
        )[0]!,
        arrivalAt: "2026-08-02T00:30:00.000Z"
      }
    ];

    expect(composeFullTrips(outbound, returns, basePlan)).toHaveLength(0);
  });
});
