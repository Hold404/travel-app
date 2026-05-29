import { isBeforeOrOnLatestReturn, isWithinArrivalWindow } from "@/lib/routing/dateWindows";
import { connectionOk, currenciesMatch } from "@/lib/routing/filters";
import type { FlightLeg, ItineraryCandidate, RoutePlan } from "@/lib/routing/types";

function candidateId(prefix: string, legs: FlightLeg[]): string {
  return `${prefix}:${legs.map((leg) => leg.id).join("+")}`;
}

function priceFor(legs: FlightLeg[]): number {
  return legs.reduce((total, leg) => total + leg.priceAmount, 0);
}

function providersFor(legs: FlightLeg[]): string[] {
  return Array.from(new Set(legs.map((leg) => leg.provider)));
}

function byDeparture(first: FlightLeg, second: FlightLeg): number {
  return Date.parse(first.departureAt) - Date.parse(second.departureAt);
}

export function buildDirectOutboundCandidates(
  legs: FlightLeg[],
  plan: RoutePlan
): ItineraryCandidate[] {
  return legs
    .filter(
      (leg) =>
        leg.origin === plan.origin &&
        plan.destinationAirports.includes(leg.destination) &&
        isWithinArrivalWindow(leg.arrivalAt, plan)
    )
    .sort(byDeparture)
    .map((leg) => ({
      id: candidateId("out-direct", [leg]),
      side: "outbound",
      kind: "direct",
      legs: [leg],
      origin: leg.origin,
      destination: leg.destination,
      departureAt: leg.departureAt,
      arrivalAt: leg.arrivalAt,
      priceAmount: leg.priceAmount,
      currency: leg.currency,
      transferAirports: [],
      providers: [leg.provider]
    }));
}

export function buildSelfTransferOutboundCandidates(
  legs: FlightLeg[],
  plan: RoutePlan
): ItineraryCandidate[] {
  const firstLegs = legs.filter(
    (leg) => leg.origin === plan.origin && plan.transferAirports.includes(leg.destination)
  );
  const secondLegs = legs.filter(
    (leg) => plan.transferAirports.includes(leg.origin) && plan.destinationAirports.includes(leg.destination)
  );
  const candidates: ItineraryCandidate[] = [];

  for (const firstLeg of firstLegs) {
    for (const secondLeg of secondLegs) {
      const pair = [firstLeg, secondLeg];
      if (
        currenciesMatch(pair) &&
        connectionOk(firstLeg, secondLeg, plan) &&
        isWithinArrivalWindow(secondLeg.arrivalAt, plan)
      ) {
        candidates.push({
          id: candidateId("out-self", pair),
          side: "outbound",
          kind: "self-transfer",
          legs: pair,
          origin: firstLeg.origin,
          destination: secondLeg.destination,
          departureAt: firstLeg.departureAt,
          arrivalAt: secondLeg.arrivalAt,
          priceAmount: priceFor(pair),
          currency: firstLeg.currency,
          transferAirports: [firstLeg.destination],
          providers: providersFor(pair)
        });
      }
    }
  }

  return candidates.sort((first, second) => Date.parse(first.departureAt) - Date.parse(second.departureAt));
}

export function buildDirectReturnCandidates(legs: FlightLeg[], plan: RoutePlan): ItineraryCandidate[] {
  return legs
    .filter(
      (leg) =>
        plan.destinationAirports.includes(leg.origin) &&
        leg.destination === plan.origin &&
        isBeforeOrOnLatestReturn(leg.arrivalAt, plan)
    )
    .sort(byDeparture)
    .map((leg) => ({
      id: candidateId("ret-direct", [leg]),
      side: "return",
      kind: "direct",
      legs: [leg],
      origin: leg.origin,
      destination: leg.destination,
      departureAt: leg.departureAt,
      arrivalAt: leg.arrivalAt,
      priceAmount: leg.priceAmount,
      currency: leg.currency,
      transferAirports: [],
      providers: [leg.provider]
    }));
}

export function buildSelfTransferReturnCandidates(
  legs: FlightLeg[],
  plan: RoutePlan
): ItineraryCandidate[] {
  const firstLegs = legs.filter(
    (leg) => plan.destinationAirports.includes(leg.origin) && plan.transferAirports.includes(leg.destination)
  );
  const secondLegs = legs.filter(
    (leg) => plan.transferAirports.includes(leg.origin) && leg.destination === plan.origin
  );
  const candidates: ItineraryCandidate[] = [];

  for (const firstLeg of firstLegs) {
    for (const secondLeg of secondLegs) {
      const pair = [firstLeg, secondLeg];
      if (
        currenciesMatch(pair) &&
        connectionOk(firstLeg, secondLeg, plan) &&
        isBeforeOrOnLatestReturn(secondLeg.arrivalAt, plan)
      ) {
        candidates.push({
          id: candidateId("ret-self", pair),
          side: "return",
          kind: "self-transfer",
          legs: pair,
          origin: firstLeg.origin,
          destination: secondLeg.destination,
          departureAt: firstLeg.departureAt,
          arrivalAt: secondLeg.arrivalAt,
          priceAmount: priceFor(pair),
          currency: firstLeg.currency,
          transferAirports: [firstLeg.destination],
          providers: providersFor(pair)
        });
      }
    }
  }

  return candidates.sort((first, second) => Date.parse(first.departureAt) - Date.parse(second.departureAt));
}
