import { airportsShareCityGroup } from "@/lib/airports/cityGroups";
import { hoursBetween } from "@/lib/routing/dateWindows";
import type { FlightLeg, RoutePlan } from "@/lib/routing/types";

export function connectionOk(firstLeg: FlightLeg, secondLeg: FlightLeg, plan: RoutePlan): boolean {
  const sameAirport = firstLeg.destination === secondLeg.origin;
  const sameCityAirportChange = !sameAirport && airportsShareCityGroup(firstLeg.destination, secondLeg.origin);

  if (!sameAirport && !sameCityAirportChange) {
    return false;
  }

  const minimumHours = sameCityAirportChange
    ? Math.max(plan.minSelfTransferHours, 5)
    : plan.minSelfTransferHours;
  const gapHours = hoursBetween(firstLeg.arrivalAt, secondLeg.departureAt);

  return gapHours >= minimumHours && gapHours <= plan.maxTransferHours;
}

export function currenciesMatch(legs: FlightLeg[]): boolean {
  if (legs.length === 0) {
    return true;
  }

  return legs.every((leg) => leg.currency === legs[0]?.currency);
}
