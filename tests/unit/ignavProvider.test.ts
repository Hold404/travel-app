import { afterEach, describe, expect, it, vi } from "vitest";
import { IgnavFlightProvider } from "@/lib/flights/ignavProvider";

describe("IgnavFlightProvider", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("maps one-way fare itineraries into flight legs", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({
        origin: "RIX",
        destination: "NCE",
        departure_date: "2026-07-22",
        itineraries: [
          {
            price: { amount: 123, currency: "EUR" },
            outbound: {
              carrier: "airBaltic",
              duration_minutes: 180,
              segments: [
                {
                  marketing_carrier_code: "BT",
                  flight_number: "671",
                  operating_carrier_name: "airBaltic",
                  departure_airport: "RIX",
                  departure_time_local: "2026-07-22T07:20:00",
                  departure_timezone: "Europe/Riga",
                  departure_time_utc: "2026-07-22T04:20:00Z",
                  arrival_airport: "NCE",
                  arrival_time_local: "2026-07-22T09:20:00",
                  arrival_timezone: "Europe/Paris",
                  arrival_time_utc: "2026-07-22T07:20:00Z",
                  duration_minutes: 180,
                  aircraft: null
                }
              ]
            },
            cabin_class: "economy",
            ignav_id: "abc123"
          }
        ]
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const provider = new IgnavFlightProvider({
      apiKey: "test-key",
      baseUrl: "https://ignav.com",
      market: "LV"
    });

    const legs = await provider.searchOneWay({
      origin: "RIX",
      destination: "NCE",
      departureDate: "2026-07-22",
      adults: 1,
      currency: "EUR"
    });

    expect(legs).toEqual([
      expect.objectContaining({
        id: "ignav-abc123",
        provider: "ignav",
        origin: "RIX",
        destination: "NCE",
        departureAt: "2026-07-22T04:20:00.000Z",
        arrivalAt: "2026-07-22T07:20:00.000Z",
        priceAmount: 123,
        currency: "EUR",
        carrier: "airBaltic",
        flightNumber: "BT671",
        stops: 0
      })
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      new URL("/api/fares/one-way", "https://ignav.com"),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "X-Api-Key": "test-key"
        })
      })
    );
  });

  it("throws a provider error on failed API responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ message: "Bad key" }, { status: 401 }))
    );

    const provider = new IgnavFlightProvider({
      apiKey: "bad-key",
      baseUrl: "https://ignav.com"
    });

    await expect(
      provider.searchOneWay({
        origin: "RIX",
        destination: "NCE",
        departureDate: "2026-07-22",
        adults: 1,
        currency: "EUR"
      })
    ).rejects.toThrow("Bad key");
  });
});
