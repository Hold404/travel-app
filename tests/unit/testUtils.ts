import { routePlanSchema, type FlightLeg, type RoutePlan } from "@/lib/routing/types";

export const basePlan: RoutePlan = routePlanSchema.parse({
  origin: "RIX",
  destinationAirports: ["NCE", "MRS"],
  transferAirports: ["MXP", "BER"],
  arrivalDateStart: "2026-07-21",
  arrivalDateEnd: "2026-07-24",
  latestReturnDate: "2026-08-01",
  minTripDays: 6,
  minSelfTransferHours: 3,
  maxTransferHours: 36,
  reasoningSummary: "Test plan"
});

export function leg(overrides: Partial<FlightLeg> & Pick<FlightLeg, "id" | "origin" | "destination" | "departureAt" | "arrivalAt">): FlightLeg {
  return {
    provider: "test",
    priceAmount: 100,
    currency: "EUR",
    stops: 0,
    ...overrides
  };
}
