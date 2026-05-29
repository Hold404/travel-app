import { NextResponse } from "next/server";
import { getFlightProvider } from "@/lib/flights/providerFactory";
import {
  buildDirectOutboundCandidates,
  buildDirectReturnCandidates,
  buildSelfTransferOutboundCandidates,
  buildSelfTransferReturnCandidates
} from "@/lib/routing/buildCandidates";
import { composeFullTrips } from "@/lib/routing/composeTrips";
import { addDays, generateDateRange } from "@/lib/routing/dateWindows";
import {
  flightLegSchema,
  searchFlightsRequestSchema,
  searchFlightsResponseSchema,
  type FlightLeg,
  type ItineraryCandidate,
  type RoutePlan,
  type SearchOneWayParams
} from "@/lib/routing/types";
import {
  addBenchmarkSavings,
  cheapestSelfTransferSaving,
  findDirectBenchmark,
  rankTrips
} from "@/lib/routing/rankTrips";
import { sanitizeTransferAirports } from "@/lib/airports/whitelist";
import { checkRateLimit, rateLimitKeyFromRequest } from "@/lib/security/rateLimit";

export const runtime = "nodejs";

type SearchPair = {
  origin: string;
  destination: string;
};

type LegFetchResult = {
  legs: FlightLeg[];
  warning?: string;
};

type FlightProviderName = "mock" | "ignav" | "amadeus";

function uniqPairs(pairs: SearchPair[]): SearchPair[] {
  const seen = new Set<string>();
  const unique: SearchPair[] = [];

  for (const pair of pairs) {
    const key = `${pair.origin}-${pair.destination}`;
    if (!seen.has(key) && pair.origin !== pair.destination) {
      seen.add(key);
      unique.push(pair);
    }
  }

  return unique;
}

async function runWithConcurrencyUntilDeadline<T>(
  tasks: Array<() => Promise<T>>,
  limit: number,
  deadlineMs: number
): Promise<{ results: T[]; skipped: number }> {
  const results: Array<T | undefined> = [];
  let nextIndex = 0;
  let launched = 0;
  const deadlineAt = Date.now() + deadlineMs;

  async function worker() {
    while (nextIndex < tasks.length && Date.now() < deadlineAt) {
      const current = nextIndex;
      nextIndex += 1;
      launched += 1;
      results[current] = await tasks[current]();
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));

  return {
    results: results.filter((result): result is T => result !== undefined),
    skipped: Math.max(0, tasks.length - launched)
  };
}

function providerName(): FlightProviderName {
  const provider = process.env.FLIGHT_PROVIDER;

  if (provider === "ignav" || provider === "amadeus") {
    return provider;
  }

  return "mock";
}

function providerConcurrency(provider: FlightProviderName): number {
  if (provider === "amadeus") {
    return 4;
  }

  if (provider === "ignav") {
    return Number(process.env.FLIGHT_SEARCH_CONCURRENCY ?? 8);
  }

  return 16;
}

function providerDeadlineMs(provider: FlightProviderName): number {
  if (provider === "mock") {
    return 60_000;
  }

  return Number(process.env.FLIGHT_SEARCH_DEADLINE_MS ?? 75_000);
}

function providerMaxRequests(provider: FlightProviderName): number {
  if (provider === "mock") {
    return Number.POSITIVE_INFINITY;
  }

  return Number(process.env.MAX_FLIGHT_SEARCH_REQUESTS ?? 350);
}

function providerMaxLegsPerRequest(provider: FlightProviderName): number {
  if (provider === "mock") {
    return Number.POSITIVE_INFINITY;
  }

  return Number(process.env.MAX_LEGS_PER_ONE_WAY_SEARCH ?? 3);
}

function maxCandidatesPerSide(provider: FlightProviderName): number {
  if (provider === "mock") {
    return Number.POSITIVE_INFINITY;
  }

  return Number(process.env.MAX_CANDIDATES_PER_SIDE ?? 250);
}

function maxComposedTrips(provider: FlightProviderName): number {
  if (provider === "mock") {
    return Number.POSITIVE_INFINITY;
  }

  return Number(process.env.MAX_COMPOSED_TRIPS ?? 5_000);
}

function stripRawFromLeg(leg: FlightLeg): FlightLeg {
  return {
    id: leg.id,
    provider: leg.provider,
    origin: leg.origin,
    destination: leg.destination,
    departureAt: leg.departureAt,
    arrivalAt: leg.arrivalAt,
    priceAmount: leg.priceAmount,
    currency: leg.currency,
    carrier: leg.carrier,
    flightNumber: leg.flightNumber,
    stops: leg.stops,
    bookingUrl: leg.bookingUrl
  };
}

function limitLegs(legs: FlightLeg[], limit: number): FlightLeg[] {
  return [...legs]
    .map(stripRawFromLeg)
    .sort((first, second) => first.priceAmount - second.priceAmount)
    .slice(0, limit);
}

function candidateSort(first: ItineraryCandidate, second: ItineraryCandidate): number {
  if (first.priceAmount !== second.priceAmount) {
    return first.priceAmount - second.priceAmount;
  }

  return Date.parse(first.arrivalAt) - Date.parse(second.arrivalAt);
}

function limitCandidates(
  candidates: ItineraryCandidate[],
  limit: number
): { candidates: ItineraryCandidate[]; capped: boolean } {
  if (candidates.length <= limit) {
    return { candidates, capped: false };
  }

  return {
    candidates: [...candidates].sort(candidateSort).slice(0, limit),
    capped: true
  };
}

function paramsForPairs(
  pairs: SearchPair[],
  dates: string[],
  adults: number,
  currency: string
): SearchOneWayParams[] {
  return pairs.flatMap((pair) =>
    dates.map((departureDate) => ({
      origin: pair.origin,
      destination: pair.destination,
      departureDate,
      adults,
      currency
    }))
  );
}

function buildSearchParams(plan: RoutePlan, adults: number, currency: string): SearchOneWayParams[] {
  const outboundArrivalDates = generateDateRange(plan.arrivalDateStart, plan.arrivalDateEnd);
  const outboundFirstTransferDates = generateDateRange(addDays(plan.arrivalDateStart, -1), plan.arrivalDateEnd);
  const returnDates = generateDateRange(addDays(plan.arrivalDateStart, plan.minTripDays), plan.latestReturnDate);
  const outboundDirect = plan.destinationAirports.map((destination) => ({
    origin: plan.origin,
    destination
  }));
  const outboundFirstTransfer = plan.transferAirports.map((transfer) => ({
    origin: plan.origin,
    destination: transfer
  }));
  const outboundSecondTransfer = plan.transferAirports.flatMap((transfer) =>
    plan.destinationAirports.map((destination) => ({ origin: transfer, destination }))
  );
  const returnDirect = plan.destinationAirports.map((destination) => ({
    origin: destination,
    destination: plan.origin
  }));
  const returnFirstTransfer = plan.destinationAirports.flatMap((destination) =>
    plan.transferAirports.map((transfer) => ({ origin: destination, destination: transfer }))
  );
  const returnSecondTransfer = plan.transferAirports.map((transfer) => ({
    origin: transfer,
    destination: plan.origin
  }));

  return [
    ...paramsForPairs(uniqPairs(outboundDirect), outboundArrivalDates, adults, currency),
    ...paramsForPairs(uniqPairs(outboundFirstTransfer), outboundFirstTransferDates, adults, currency),
    ...paramsForPairs(uniqPairs(outboundSecondTransfer), outboundArrivalDates, adults, currency),
    ...paramsForPairs(uniqPairs(returnDirect), returnDates, adults, currency),
    ...paramsForPairs(uniqPairs(returnFirstTransfer), returnDates, adults, currency),
    ...paramsForPairs(uniqPairs(returnSecondTransfer), returnDates, adults, currency)
  ];
}

export async function POST(request: Request) {
  if (
    !checkRateLimit({
      key: `search:${rateLimitKeyFromRequest(request)}`,
      limit: 20,
      windowMs: 60_000
    })
  ) {
    return NextResponse.json({ error: "Too many flight-search requests. Try again shortly." }, { status: 429 });
  }

  const payload = (await request.json().catch(() => null)) as unknown;
  const parsed = searchFlightsRequestSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid flight search request.", details: parsed.error.flatten() }, { status: 400 });
  }

  const provider = getFlightProvider();
  const activeProvider = providerName();
  const plan: RoutePlan = {
    ...parsed.data.plan,
    transferAirports: parsed.data.useTransferWhitelist
      ? sanitizeTransferAirports(
          parsed.data.plan.transferAirports,
          parsed.data.plan.origin,
          parsed.data.plan.destinationAirports,
          []
        )
      : []
  };
  const rawParamsList = buildSearchParams(plan, parsed.data.adults, parsed.data.currency);
  const maxRequests = providerMaxRequests(activeProvider);
  const maxLegs = providerMaxLegsPerRequest(activeProvider);
  const paramsList = rawParamsList.slice(0, maxRequests);
  const initialWarnings =
    rawParamsList.length > paramsList.length
      ? [
          `Search was capped to ${paramsList.length} of ${rawParamsList.length} one-way provider requests. Reduce destinations, transfers, or date range for a more exhaustive search.`
        ]
      : [];

  const { results: fetchResults, skipped } = await runWithConcurrencyUntilDeadline<LegFetchResult>(
    paramsList.map((params) => async () => {
      try {
        const legs = await provider.searchOneWay(params);
        const validated = flightLegSchema.array().safeParse(legs);

        if (!validated.success) {
          return {
            legs: [],
            warning: `${params.origin}-${params.destination} ${params.departureDate}: provider returned invalid leg data.`
          };
        }

        return { legs: limitLegs(validated.data, maxLegs) };
      } catch (error) {
        const message = error instanceof Error ? error.message : "provider request failed";
        return {
          legs: [],
          warning: `${params.origin}-${params.destination} ${params.departureDate}: ${message}`
        };
      }
    }),
    providerConcurrency(activeProvider),
    providerDeadlineMs(activeProvider)
  );

  const legs = fetchResults.flatMap((result) => result.legs);
  const warnings = [
    ...initialWarnings,
    ...(skipped > 0
      ? [`Search deadline reached before ${skipped} one-way provider requests could be started.`]
      : []),
    ...fetchResults.flatMap((result) => (result.warning ? [result.warning] : []))
  ];
  const unboundedOutbounds = [
    ...buildDirectOutboundCandidates(legs, plan),
    ...buildSelfTransferOutboundCandidates(legs, plan)
  ];
  const unboundedReturns = [
    ...buildDirectReturnCandidates(legs, plan),
    ...buildSelfTransferReturnCandidates(legs, plan)
  ];
  const outboundLimit = limitCandidates(unboundedOutbounds, maxCandidatesPerSide(activeProvider));
  const returnLimit = limitCandidates(unboundedReturns, maxCandidatesPerSide(activeProvider));
  const candidateWarnings = [
    ...(outboundLimit.capped
      ? [
          `Outbound candidates were capped to ${outboundLimit.candidates.length} cheapest feasible options to keep memory bounded.`
        ]
      : []),
    ...(returnLimit.capped
      ? [
          `Return candidates were capped to ${returnLimit.candidates.length} cheapest feasible options to keep memory bounded.`
        ]
      : [])
  ];
  const composed = composeFullTrips(outboundLimit.candidates, returnLimit.candidates, plan, {
    maxTrips: maxComposedTrips(activeProvider)
  });
  const composedWasCapped =
    outboundLimit.candidates.length * returnLimit.candidates.length > maxComposedTrips(activeProvider) &&
    composed.length >= maxComposedTrips(activeProvider);
  const finalWarnings = [
    ...warnings,
    ...candidateWarnings,
    ...(composedWasCapped
      ? [`Trip composition was capped to ${composed.length} candidate combinations to prevent memory exhaustion.`]
      : [])
  ];
  const benchmark = findDirectBenchmark(composed);
  const ranked = addBenchmarkSavings(rankTrips(composed), benchmark);
  const response = searchFlightsResponseSchema.parse({
    results: ranked.slice(0, 50),
    benchmark,
    cheapestSelfTransferSaving: cheapestSelfTransferSaving(ranked, benchmark),
    searchedLegs: paramsList.length,
    warnings: finalWarnings
  });

  return NextResponse.json(response);
}
