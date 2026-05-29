import type { FlightProvider } from "@/lib/flights/provider";
import { validateSearchOneWayParams } from "@/lib/flights/provider";
import { airportExists } from "@/lib/airports/whitelist";
import type { FlightLeg, SearchOneWayParams } from "@/lib/routing/types";

type MockRouteOverride = {
  date: string;
  depart: string;
  arrive: string;
  price: number;
  carrier: string;
  flightNumber: string;
};

const OVERRIDES: Record<string, MockRouteOverride[]> = {
  "RIX-NCE": [
    {
      date: "2026-07-22",
      depart: "07:15",
      arrive: "10:20",
      price: 210,
      carrier: "BT",
      flightNumber: "BT671"
    }
  ],
  "NCE-RIX": [
    {
      date: "2026-07-30",
      depart: "15:30",
      arrive: "19:25",
      price: 180,
      carrier: "BT",
      flightNumber: "BT672"
    }
  ],
  "RIX-MRS": [
    {
      date: "2026-07-23",
      depart: "09:05",
      arrive: "12:25",
      price: 190,
      carrier: "BT",
      flightNumber: "BT689"
    }
  ],
  "MRS-RIX": [
    {
      date: "2026-07-30",
      depart: "11:20",
      arrive: "15:25",
      price: 140,
      carrier: "BT",
      flightNumber: "BT690"
    }
  ],
  "RIX-MXP": [
    {
      date: "2026-07-21",
      depart: "18:00",
      arrive: "20:00",
      price: 48,
      carrier: "FR",
      flightNumber: "FR4711"
    }
  ],
  "MXP-NCE": [
    {
      date: "2026-07-22",
      depart: "08:30",
      arrive: "09:40",
      price: 42,
      carrier: "U2",
      flightNumber: "U22411"
    }
  ],
  "NCE-BER": [
    {
      date: "2026-07-29",
      depart: "10:00",
      arrive: "12:05",
      price: 52,
      carrier: "U2",
      flightNumber: "U25144"
    }
  ],
  "BER-RIX": [
    {
      date: "2026-07-29",
      depart: "17:20",
      arrive: "20:05",
      price: 60,
      carrier: "FR",
      flightNumber: "FR2601"
    }
  ],
  "MRS-BER": [
    {
      date: "2026-07-29",
      depart: "09:40",
      arrive: "11:55",
      price: 49,
      carrier: "U2",
      flightNumber: "U24651"
    }
  ]
};

function routeKey(params: SearchOneWayParams): string {
  return `${params.origin}-${params.destination}`;
}

function isoAt(date: string, time: string): string {
  return `${date}T${time}:00.000Z`;
}

function hashRoute(value: string): number {
  return [...value].reduce((hash, character) => hash + character.charCodeAt(0), 0);
}

function buildOverrideLeg(params: SearchOneWayParams, override: MockRouteOverride): FlightLeg {
  const id = `mock-${params.origin}-${params.destination}-${override.date}-${override.flightNumber}`;

  return {
    id,
    provider: "mock",
    origin: params.origin,
    destination: params.destination,
    departureAt: isoAt(override.date, override.depart),
    arrivalAt: isoAt(override.date, override.arrive),
    priceAmount: override.price * params.adults,
    currency: params.currency,
    carrier: override.carrier,
    flightNumber: override.flightNumber,
    stops: 0,
    bookingUrl: `https://example.com/book/${id}`
  };
}

function buildSyntheticLeg(params: SearchOneWayParams): FlightLeg | undefined {
  if (!airportExists(params.origin) || !airportExists(params.destination)) {
    return undefined;
  }

  const hash = hashRoute(`${params.origin}${params.destination}${params.departureDate}`);

  if (hash % 5 === 0) {
    return undefined;
  }

  const departHour = 6 + (hash % 10);
  const durationHours = 2 + (hash % 3);
  const price = (85 + (hash % 170)) * params.adults;
  const carrier = hash % 2 === 0 ? "BT" : "FR";
  const flightNumber = `${carrier}${100 + (hash % 800)}`;
  const id = `mock-${params.origin}-${params.destination}-${params.departureDate}-${flightNumber}`;

  return {
    id,
    provider: "mock",
    origin: params.origin,
    destination: params.destination,
    departureAt: `${params.departureDate}T${String(departHour).padStart(2, "0")}:15:00.000Z`,
    arrivalAt: `${params.departureDate}T${String(departHour + durationHours).padStart(2, "0")}:45:00.000Z`,
    priceAmount: price,
    currency: params.currency,
    carrier,
    flightNumber,
    stops: 0,
    bookingUrl: `https://example.com/book/${id}`
  };
}

export class MockFlightProvider implements FlightProvider {
  async searchOneWay(rawParams: SearchOneWayParams): Promise<FlightLeg[]> {
    const params = validateSearchOneWayParams(rawParams);
    const overrides = OVERRIDES[routeKey(params)]?.filter(
      (override) => override.date === params.departureDate
    );

    if (overrides?.length) {
      return overrides.map((override) => buildOverrideLeg(params, override));
    }

    const synthetic = buildSyntheticLeg(params);
    return synthetic ? [synthetic] : [];
  }
}
