import type { RoutePlan } from "@/lib/routing/types";

export const HOURS_MS = 60 * 60 * 1000;
export const DAYS_MS = 24 * HOURS_MS;

export function parseIsoDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

export function startOfIsoDate(date: string): Date {
  return parseIsoDate(date);
}

export function endOfIsoDate(date: string): Date {
  return new Date(`${date}T23:59:59.999Z`);
}

export function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  return formatIsoDate(new Date(parseIsoDate(date).getTime() + days * DAYS_MS));
}

export function generateDateRange(start: string, end: string): string[] {
  const dates: string[] = [];
  let cursor = parseIsoDate(start).getTime();
  const last = parseIsoDate(end).getTime();

  while (cursor <= last) {
    dates.push(formatIsoDate(new Date(cursor)));
    cursor += DAYS_MS;
  }

  return dates;
}

export function generateCandidateDates(plan: RoutePlan): string[] {
  return generateDateRange(addDays(plan.arrivalDateStart, -1), plan.latestReturnDate);
}

export function isWithinArrivalWindow(arrivalAt: string, plan: RoutePlan): boolean {
  const arrival = Date.parse(arrivalAt);
  return arrival >= startOfIsoDate(plan.arrivalDateStart).getTime() && arrival <= endOfIsoDate(plan.arrivalDateEnd).getTime();
}

export function isBeforeOrOnLatestReturn(arrivalAt: string, plan: RoutePlan): boolean {
  return Date.parse(arrivalAt) <= endOfIsoDate(plan.latestReturnDate).getTime();
}

export function hoursBetween(first: string, second: string): number {
  return (Date.parse(second) - Date.parse(first)) / HOURS_MS;
}

export function tripLengthDays(destinationArrivalAt: string, returnDepartureAt: string): number {
  return Math.floor((Date.parse(returnDepartureAt) - Date.parse(destinationArrivalAt)) / DAYS_MS);
}

export function meetsMinTripDays(
  destinationArrivalAt: string,
  returnDepartureAt: string,
  minTripDays: number
): boolean {
  return Date.parse(returnDepartureAt) - Date.parse(destinationArrivalAt) >= minTripDays * DAYS_MS;
}
