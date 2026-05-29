import type { TripResult } from "@/lib/routing/types";

function byPriceThenLegsThenArrival(first: TripResult, second: TripResult): number {
  if (first.totalPrice !== second.totalPrice) {
    return first.totalPrice - second.totalPrice;
  }

  if (first.totalLegs !== second.totalLegs) {
    return first.totalLegs - second.totalLegs;
  }

  return Date.parse(first.return.arrivalAt) - Date.parse(second.return.arrivalAt);
}

export function rankTrips(trips: TripResult[]): TripResult[] {
  return [...trips].sort(byPriceThenLegsThenArrival).map((trip, index) => ({
    ...trip,
    rank: index + 1
  }));
}

export function findDirectBenchmark(trips: TripResult[]): TripResult | undefined {
  return rankTrips(trips.filter((trip) => !trip.hasSelfTransfer))[0];
}

export function addBenchmarkSavings(trips: TripResult[], benchmark?: TripResult): TripResult[] {
  if (!benchmark) {
    return trips;
  }

  return trips.map((trip) => {
    if (!trip.hasSelfTransfer || trip.totalPrice >= benchmark.totalPrice) {
      return trip;
    }

    return {
      ...trip,
      savingVsBenchmark: benchmark.totalPrice - trip.totalPrice
    };
  });
}

export function cheapestSelfTransferSaving(
  trips: TripResult[],
  benchmark?: TripResult
): number | undefined {
  if (!benchmark) {
    return undefined;
  }

  const cheapestSelfTransfer = rankTrips(trips.filter((trip) => trip.hasSelfTransfer))[0];

  if (!cheapestSelfTransfer || cheapestSelfTransfer.totalPrice >= benchmark.totalPrice) {
    return undefined;
  }

  return benchmark.totalPrice - cheapestSelfTransfer.totalPrice;
}
