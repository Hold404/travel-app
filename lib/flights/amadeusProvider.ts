import type { FlightProvider } from "@/lib/flights/provider";
import { FlightProviderError, validateSearchOneWayParams } from "@/lib/flights/provider";
import type { FlightLeg, SearchOneWayParams } from "@/lib/routing/types";

type AmadeusTokenResponse = {
  access_token: string;
  expires_in: number;
  token_type: string;
};

type AmadeusSegment = {
  departure?: {
    iataCode?: string;
    at?: string;
  };
  arrival?: {
    iataCode?: string;
    at?: string;
  };
  carrierCode?: string;
  number?: string;
};

type AmadeusItinerary = {
  segments?: AmadeusSegment[];
};

type AmadeusOffer = {
  id?: string;
  price?: {
    grandTotal?: string;
    currency?: string;
  };
  itineraries?: AmadeusItinerary[];
};

type AmadeusOfferResponse = {
  data?: AmadeusOffer[];
  errors?: Array<{ title?: string; detail?: string; status?: string }>;
};

export type AmadeusProviderConfig = {
  clientId: string;
  clientSecret: string;
  baseUrl: string;
};

export class AmadeusFlightProvider implements FlightProvider {
  private accessToken?: string;
  private tokenExpiresAt = 0;

  constructor(private readonly config: AmadeusProviderConfig) {}

  async searchOneWay(rawParams: SearchOneWayParams): Promise<FlightLeg[]> {
    const params = validateSearchOneWayParams(rawParams);
    const token = await this.getAccessToken();
    const url = new URL("/v2/shopping/flight-offers", this.config.baseUrl);
    url.searchParams.set("originLocationCode", params.origin);
    url.searchParams.set("destinationLocationCode", params.destination);
    url.searchParams.set("departureDate", params.departureDate);
    url.searchParams.set("adults", String(params.adults));
    url.searchParams.set("currencyCode", params.currency);
    url.searchParams.set("max", process.env.AMADEUS_MAX_RESULTS_PER_SEARCH ?? "5");

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      },
      cache: "no-store"
    });

    const payload = (await response.json().catch(() => ({}))) as AmadeusOfferResponse;

    if (!response.ok) {
      throw new FlightProviderError(
        payload.errors?.[0]?.detail ?? payload.errors?.[0]?.title ?? "Amadeus flight search failed.",
        "amadeus",
        response.status
      );
    }

    return (payload.data ?? []).flatMap((offer) => this.mapOfferToLegs(offer, params));
  }

  private async getAccessToken(): Promise<string> {
    const now = Date.now();

    if (this.accessToken && now < this.tokenExpiresAt) {
      return this.accessToken;
    }

    const body = new URLSearchParams({
      grant_type: "client_credentials",
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret
    });

    const response = await fetch(new URL("/v1/security/oauth2/token", this.config.baseUrl), {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json"
      },
      body,
      cache: "no-store"
    });

    const payload = (await response.json().catch(() => ({}))) as Partial<AmadeusTokenResponse>;

    if (!response.ok || !payload.access_token || !payload.expires_in) {
      throw new FlightProviderError("Could not authenticate with Amadeus.", "amadeus", response.status);
    }

    this.accessToken = payload.access_token;
    this.tokenExpiresAt = now + Math.max(60, payload.expires_in - 60) * 1000;
    return payload.access_token;
  }

  private mapOfferToLegs(offer: AmadeusOffer, params: SearchOneWayParams): FlightLeg[] {
    const itinerary = offer.itineraries?.[0];
    const segments = itinerary?.segments ?? [];

    if (segments.length === 0) {
      return [];
    }

    const first = segments[0];
    const last = segments[segments.length - 1];
    const departureAt = first?.departure?.at;
    const arrivalAt = last?.arrival?.at;
    const origin = first?.departure?.iataCode;
    const destination = last?.arrival?.iataCode;
    const priceAmount = Number(offer.price?.grandTotal);

    if (!departureAt || !arrivalAt || !origin || !destination || !Number.isFinite(priceAmount)) {
      return [];
    }

    return [
      {
        id: `amadeus-${offer.id ?? `${origin}-${destination}-${departureAt}`}`,
        provider: "amadeus",
        origin,
        destination,
        departureAt: normalizeAmadeusDateTime(departureAt),
        arrivalAt: normalizeAmadeusDateTime(arrivalAt),
        priceAmount,
        currency: offer.price?.currency ?? params.currency,
        carrier: first.carrierCode,
        flightNumber: first.carrierCode && first.number ? `${first.carrierCode}${first.number}` : undefined,
        stops: Math.max(0, segments.length - 1)
      }
    ];
  }
}

function normalizeAmadeusDateTime(value: string): string {
  if (value.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(value)) {
    return new Date(value).toISOString();
  }

  // Amadeus often returns local datetimes without offsets. For deterministic filtering in this
  // MVP we treat them as UTC and keep the provider boundary stable for a later timezone upgrade.
  return new Date(`${value}Z`).toISOString();
}
