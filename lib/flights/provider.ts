import { flightLegSchema, searchOneWayParamsSchema } from "@/lib/routing/types";
import type { FlightLeg, SearchOneWayParams } from "@/lib/routing/types";

export interface FlightProvider {
  searchOneWay(params: SearchOneWayParams): Promise<FlightLeg[]>;
}

export class FlightProviderError extends Error {
  constructor(
    message: string,
    public readonly provider: string,
    public readonly status?: number
  ) {
    super(message);
    this.name = "FlightProviderError";
  }
}

export function validateSearchOneWayParams(params: SearchOneWayParams): SearchOneWayParams {
  return searchOneWayParamsSchema.parse(params);
}

export function validateFlightLegs(legs: FlightLeg[]): FlightLeg[] {
  return flightLegSchema.array().parse(legs);
}
