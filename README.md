THIS IS FULLY VIBE CODED APP.

# Riga Flight Finder

A Next.js App Router MVP for finding the cheapest feasible Riga-origin itinerary by composing one-way flight legs. It supports direct trips, direct open-jaw trips, one self-transfer outbound, one self-transfer return, and self-transfer open-jaw trips.

## Setup

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open http://localhost:3000.

The app works without external keys when `FLIGHT_PROVIDER=mock`.

## Environment Variables

```bash
OPENAI_API_KEY=
FLIGHT_PROVIDER=mock
IGNAV_API_KEY=
IGNAV_BASE_URL=https://ignav.com
IGNAV_MARKET=LV
IGNAV_REQUEST_TIMEOUT_MS=8000
IGNAV_MAX_RESULTS_PER_SEARCH=3
FLIGHT_SEARCH_CONCURRENCY=8
FLIGHT_SEARCH_DEADLINE_MS=75000
MAX_FLIGHT_SEARCH_REQUESTS=350
MAX_LEGS_PER_ONE_WAY_SEARCH=3
MAX_CANDIDATES_PER_SIDE=250
MAX_COMPOSED_TRIPS=5000
AMADEUS_CLIENT_ID=
AMADEUS_CLIENT_SECRET=
AMADEUS_BASE_URL=https://test.api.amadeus.com
AMADEUS_MAX_RESULTS_PER_SEARCH=5
```

Use `FLIGHT_PROVIDER=ignav` for the practical live-price provider, or `FLIGHT_PROVIDER=amadeus` if you later get Amadeus credentials. Never expose `OPENAI_API_KEY`, `IGNAV_API_KEY`, `AMADEUS_CLIENT_ID`, or `AMADEUS_CLIENT_SECRET` to the browser.

## How GPT Route Planning Works

`/api/plan-routes` validates the user request with Zod and calls `planRouteSearch(input)` in `lib/openai/routePlanner.ts`.

The GPT call:

- Uses the official `openai` package.
- Reads `OPENAI_API_KEY` from `process.env`.
- Uses the Responses API with structured JSON output.
- Receives origin, destination airports, date constraints, transfer timing, passenger count, and currency.
- Produces only a route plan and transfer-airport whitelist.
- Never calls flight APIs.

If OpenAI is not configured, errors, or returns invalid output, the app falls back to a deterministic European low-cost and major-hub transfer shortlist. The shortlist is sanitized to exclude unknown airports, non-European airports, the origin, and destination airports.

## How Flight Search Works

`/api/search-flights` validates the final route plan, builds a one-way leg database, and then composes trips deterministically.

The route-plan editor includes a transfer-whitelist switch. When it is off, the server searches only direct and open-jaw combinations and skips self-transfer leg groups. When it is on, the server uses the editable transfer-airport chips exactly as submitted.

It fetches one-way legs for:

- Origin to each destination.
- Origin to each transfer airport.
- Each transfer airport to each destination.
- Each destination to origin.
- Each destination to each transfer airport.
- Each transfer airport to origin.

Candidate dates are generated from one day before the arrival window through the latest return date. The app then filters actual flight datetimes in code for arrival window, connection gaps, minimum trip length, and latest return arrival.

Ranking is deterministic:

1. Raw total ticket price ascending.
2. Fewer total legs.
3. Earlier arrival back at origin.

There are no comfort or risk penalties added to price.

## Provider Abstraction

`FlightProvider` exposes one method:

```ts
searchOneWay(params: SearchOneWayParams): Promise<FlightLeg[]>
```

Implemented providers:

- `MockFlightProvider`: deterministic local/dev/test data.
- `IgnavFlightProvider`: self-serve one-way fare search using a single API key. This is the recommended MVP provider because it returns segment-level UTC timestamps and fare prices from a simple REST API.
- `AmadeusFlightProvider`: OAuth client credentials, cached token, one-way Flight Offers Search, and stable mapping to `FlightLeg`.

Ignav notes:

- Get a key at https://ignav.com/signup.
- Set `FLIGHT_PROVIDER=ignav`, `IGNAV_API_KEY=...`, `IGNAV_BASE_URL=https://ignav.com`, and `IGNAV_MARKET=LV`.
- `IGNAV_MARKET` is a two-letter country market. `LV` returns EUR pricing and Riga-relevant localization.
- Live provider searches are bounded by request timeouts, per-search result caps, candidate caps, and a composition cap so broad searches return partial results and warnings instead of waiting indefinitely or exhausting memory.
- The provider maps each returned one-way itinerary to one `FlightLeg`. Multi-segment provider itineraries are represented as one priced leg with `stops`.
- Ignav also supports booking-link lookup by `ignav_id`; the MVP keeps the stable leg id shape and intentionally strips raw provider payloads from composed results to keep memory bounded.

Amadeus notes:

- The MVP uses the simple GET Flight Offers Search endpoint.
- Amadeus may not include every low-cost carrier or fare source.
- Amadeus datetimes can be local without offsets; this MVP normalizes them as UTC at the provider boundary and leaves richer timezone handling as a future improvement.
- Production should add a persistent request queue/cache to respect provider rate limits and reduce duplicate searches.

## Commands

```bash
pnpm dev
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
pnpm test:all
```

## Testing

Unit tests cover:

- Date window generation.
- Connection timing.
- Direct and self-transfer outbound candidates.
- Direct and self-transfer return candidates.
- Open-jaw composition.
- Minimum trip days and latest return filtering.
- Raw-price ranking.
- Direct vs self-transfer ordering.
- GPT invalid-output fallback.
- Airport whitelist deduplication and absurd-transfer exclusion.

Playwright E2E tests mock `/api/plan-routes` and `/api/search-flights`, so no real OpenAI or Amadeus keys are required.

## Limitations

- Only one self-transfer is allowed per direction.
- Same-airport transfer is the main MVP path. Same-city airport-change timing is represented in connection filtering, but no ground-transfer optimizer is implemented.
- The mock provider is deterministic and useful for development, not real fare availability.
- No permanent user data is stored.
- In-memory rate limiting is included as a basic guard; production should replace it with distributed rate limiting and observability.

## Future Improvements

- Add fare caching and request queueing.
- Add richer airport/city geography and transfer feasibility scoring.
- Add timezone-aware provider normalization.
- Add booking-provider deeplink adapters.
- Add destination-area presets and airport autocomplete.
- Add persisted anonymous search history only if privacy requirements are defined.
