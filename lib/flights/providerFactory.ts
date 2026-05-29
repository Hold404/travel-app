import { AmadeusFlightProvider } from "@/lib/flights/amadeusProvider";
import { IgnavFlightProvider } from "@/lib/flights/ignavProvider";
import type { FlightProvider } from "@/lib/flights/provider";
import { MockFlightProvider } from "@/lib/flights/mockProvider";

export function getFlightProvider(): FlightProvider {
  const provider = process.env.FLIGHT_PROVIDER ?? "mock";

  if (provider === "amadeus") {
    const clientId = process.env.AMADEUS_CLIENT_ID;
    const clientSecret = process.env.AMADEUS_CLIENT_SECRET;
    const baseUrl = process.env.AMADEUS_BASE_URL ?? "https://test.api.amadeus.com";

    if (!clientId || !clientSecret) {
      throw new Error("AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET are required for FLIGHT_PROVIDER=amadeus.");
    }

    return new AmadeusFlightProvider({ clientId, clientSecret, baseUrl });
  }

  if (provider === "ignav") {
    const apiKey = process.env.IGNAV_API_KEY;
    const baseUrl = process.env.IGNAV_BASE_URL ?? "https://ignav.com";
    const market = process.env.IGNAV_MARKET;
    const timeoutMs = Number(process.env.IGNAV_REQUEST_TIMEOUT_MS ?? 8_000);
    const maxResults = Number(process.env.IGNAV_MAX_RESULTS_PER_SEARCH ?? 3);

    if (!apiKey) {
      throw new Error("IGNAV_API_KEY is required for FLIGHT_PROVIDER=ignav.");
    }

    return new IgnavFlightProvider({ apiKey, baseUrl, market, timeoutMs, maxResults });
  }

  return new MockFlightProvider();
}
