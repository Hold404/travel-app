import type { FlightProvider } from "@/lib/flights/provider";
import { FlightProviderError, validateSearchOneWayParams } from "@/lib/flights/provider";
import type { FlightLeg, SearchOneWayParams } from "@/lib/routing/types";

type IgnavSegment = {
  marketing_carrier_code: string | null;
  flight_number: string | null;
  operating_carrier_name: string | null;
  departure_airport: string;
  departure_time_local: string;
  departure_timezone: string | null;
  departure_time_utc: string | null;
  arrival_airport: string;
  arrival_time_local: string;
  arrival_timezone: string | null;
  arrival_time_utc: string | null;
  duration_minutes: number;
  aircraft: string | null;
};

type IgnavItinerary = {
  price: {
    amount: number;
    currency: string;
  };
  outbound: {
    carrier?: string;
    duration_minutes?: number;
    segments: IgnavSegment[];
  };
  cabin_class: string;
  ignav_id: string;
};

type IgnavErrorResponse = {
  error?: string;
  message?: string;
};

type IgnavOneWayResponse = {
  origin: string;
  destination: string;
  departure_date: string;
  itineraries: IgnavItinerary[];
};

export type IgnavProviderConfig = {
  apiKey: string;
  baseUrl: string;
  market?: string;
  timeoutMs?: number;
  maxResults?: number;
};

export class IgnavFlightProvider implements FlightProvider {
  constructor(private readonly config: IgnavProviderConfig) {}

  async searchOneWay(rawParams: SearchOneWayParams): Promise<FlightLeg[]> {
    const params = validateSearchOneWayParams(rawParams);
    const response = await fetch(new URL("/api/fares/one-way", this.config.baseUrl), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": this.config.apiKey
      },
      body: JSON.stringify({
        origin: params.origin,
        destination: params.destination,
        departure_date: params.departureDate,
        adults: params.adults,
        cabin_class: "economy",
        market: this.config.market ?? currencyToIgnavMarket(params.currency)
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(this.config.timeoutMs ?? 8_000)
    });

    const payload = (await response.json().catch(() => ({}))) as
      | IgnavOneWayResponse
      | IgnavErrorResponse;

    if (!response.ok) {
      throw new FlightProviderError(
        "message" in payload && payload.message
          ? payload.message
          : "error" in payload && payload.error
            ? payload.error
            : "Ignav fare search failed.",
        "ignav",
        response.status
      );
    }

    return this.mapResponseToLegs(payload as IgnavOneWayResponse, params);
  }

  private mapResponseToLegs(payload: IgnavOneWayResponse, params: SearchOneWayParams): FlightLeg[] {
    return payload.itineraries
      .filter((itinerary) => Number.isFinite(itinerary.price.amount))
      .sort((first, second) => first.price.amount - second.price.amount)
      .slice(0, this.config.maxResults ?? 3)
      .flatMap((itinerary) => {
        const segments = itinerary.outbound.segments;

        if (segments.length === 0) {
          return [];
        }

        const first = segments[0];
        const last = segments[segments.length - 1];

        if (!first.departure_time_utc || !last.arrival_time_utc) {
          return [];
        }

        return [
          {
            id: `ignav-${itinerary.ignav_id}`,
            provider: "ignav",
            origin: first.departure_airport,
            destination: last.arrival_airport,
            departureAt: normalizeUtc(first.departure_time_utc),
            arrivalAt: normalizeUtc(last.arrival_time_utc),
            priceAmount: itinerary.price.amount,
            currency: itinerary.price.currency || params.currency,
            carrier: itinerary.outbound.carrier ?? first.operating_carrier_name ?? undefined,
            flightNumber:
              first.marketing_carrier_code && first.flight_number
                ? `${first.marketing_carrier_code}${first.flight_number}`
                : undefined,
            stops: Math.max(0, segments.length - 1)
          }
        ];
      });
  }
}

function normalizeUtc(value: string): string {
  return new Date(value).toISOString();
}

function currencyToIgnavMarket(currency: string): string {
  const normalized = currency.toUpperCase();

  if (normalized === "EUR") {
    return "LV";
  }

  if (normalized === "GBP") {
    return "GB";
  }

  if (normalized === "USD") {
    return "US";
  }

  return "US";
}
