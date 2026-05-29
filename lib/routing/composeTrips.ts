import {
  isBeforeOrOnLatestReturn,
  isWithinArrivalWindow,
  meetsMinTripDays,
  tripLengthDays
} from "@/lib/routing/dateWindows";
import type { ItineraryCandidate, RoutePlan, TripResult } from "@/lib/routing/types";

function providersFor(outbound: ItineraryCandidate, returnCandidate: ItineraryCandidate): string[] {
  return Array.from(new Set([...outbound.providers, ...returnCandidate.providers]));
}

function routeTypeFor(outbound: ItineraryCandidate, returnCandidate: ItineraryCandidate) {
  const hasSelfTransfer = outbound.kind === "self-transfer" || returnCandidate.kind === "self-transfer";
  const isOpenJaw = outbound.destination !== returnCandidate.origin;

  if (hasSelfTransfer && isOpenJaw) {
    return "self-transfer open-jaw" as const;
  }

  if (hasSelfTransfer) {
    return "self-transfer" as const;
  }

  if (isOpenJaw) {
    return "open-jaw" as const;
  }

  return "direct" as const;
}

export function composeFullTrips(
  outbounds: ItineraryCandidate[],
  returns: ItineraryCandidate[],
  plan: RoutePlan,
  options?: { maxTrips?: number }
): TripResult[] {
  const trips: TripResult[] = [];
  const maxTrips = options?.maxTrips ?? Number.POSITIVE_INFINITY;

  for (const outbound of outbounds) {
    for (const returnCandidate of returns) {
      if (trips.length >= maxTrips) {
        return trips;
      }

      if (outbound.currency !== returnCandidate.currency) {
        continue;
      }

      if (!isWithinArrivalWindow(outbound.arrivalAt, plan)) {
        continue;
      }

      if (!meetsMinTripDays(outbound.arrivalAt, returnCandidate.departureAt, plan.minTripDays)) {
        continue;
      }

      if (!isBeforeOrOnLatestReturn(returnCandidate.arrivalAt, plan)) {
        continue;
      }

      const hasSelfTransfer =
        outbound.kind === "self-transfer" || returnCandidate.kind === "self-transfer";
      const isOpenJaw = outbound.destination !== returnCandidate.origin;
      const totalLegs = outbound.legs.length + returnCandidate.legs.length;
      const totalPrice = outbound.priceAmount + returnCandidate.priceAmount;

      trips.push({
        id: `trip:${outbound.id}:${returnCandidate.id}`,
        rank: 1,
        totalPrice,
        currency: outbound.currency,
        routeType: routeTypeFor(outbound, returnCandidate),
        outbound,
        return: returnCandidate,
        arrivalAirport: outbound.destination,
        returnAirport: returnCandidate.origin,
        tripLengthDays: tripLengthDays(outbound.arrivalAt, returnCandidate.departureAt),
        totalLegs,
        providers: providersFor(outbound, returnCandidate),
        hasSelfTransfer,
        isOpenJaw
      });
    }
  }

  return trips;
}
