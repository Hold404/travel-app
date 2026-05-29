"use client";

import { useCallback, useMemo, useState } from "react";
import { PlaneTakeoff } from "lucide-react";
import { ResultsList } from "@/components/ResultsList";
import { RoutePlanEditor } from "@/components/RoutePlanEditor";
import { SearchForm } from "@/components/SearchForm";
import { normalizeAirportList } from "@/lib/airports/whitelist";
import type {
  PlanRoutesRequest,
  RoutePlan,
  SearchFlightsResponse,
  SearchFormValues
} from "@/lib/routing/types";

type AsyncState = "idle" | "loading" | "success" | "error";

function requestFromForm(values: SearchFormValues): PlanRoutesRequest {
  return {
    origin: values.origin.trim().toUpperCase(),
    destinationAirports: normalizeAirportList(values.destinationAirportsText),
    arrivalDateStart: values.arrivalDateStart,
    arrivalDateEnd: values.arrivalDateEnd,
    latestReturnDate: values.latestReturnDate,
    minTripDays: values.minTripDays,
    transferAirports: normalizeAirportList(values.transferAirportsText ?? ""),
    maxTransferHours: values.maxTransferHours,
    minSelfTransferHours: values.minSelfTransferHours,
    adults: values.adults,
    currency: values.currency.trim().toUpperCase()
  };
}

async function readError(response: Response): Promise<string> {
  const payload = (await response.json().catch(() => null)) as { error?: string } | null;
  return payload?.error ?? "Request failed. Please try again.";
}

export function FlightSearchApp() {
  const [lastForm, setLastForm] = useState<SearchFormValues | null>(null);
  const [routePlan, setRoutePlan] = useState<RoutePlan | null>(null);
  const [results, setResults] = useState<SearchFlightsResponse | null>(null);
  const [planState, setPlanState] = useState<AsyncState>("idle");
  const [searchState, setSearchState] = useState<AsyncState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [useTransferWhitelist, setUseTransferWhitelist] = useState(true);

  const adults = lastForm?.adults ?? 1;
  const currency = lastForm?.currency.trim().toUpperCase() ?? "EUR";

  const canSearch = useMemo(
    () => Boolean(routePlan && planState !== "loading" && searchState !== "loading"),
    [planState, routePlan, searchState]
  );

  const handlePlanRoutes = useCallback(async (values: SearchFormValues) => {
    setLastForm(values);
    setPlanState("loading");
    setSearchState("idle");
    setError(null);
    setResults(null);
    setUseTransferWhitelist(true);

    try {
      const response = await fetch("/api/plan-routes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestFromForm(values))
      });

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      const payload = (await response.json()) as { plan: RoutePlan };
      setRoutePlan(payload.plan);
      setPlanState("success");
    } catch (requestError) {
      setPlanState("error");
      setError(requestError instanceof Error ? requestError.message : "Could not plan routes.");
    }
  }, []);

  const handleSearch = useCallback(async () => {
    if (!routePlan) {
      return;
    }

    setSearchState("loading");
    setError(null);
    setResults(null);

    try {
      const response = await fetch("/api/search-flights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: routePlan, useTransferWhitelist, adults, currency })
      });

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      const payload = (await response.json()) as SearchFlightsResponse;
      setResults(payload);
      setSearchState("success");
    } catch (requestError) {
      setSearchState("error");
      setError(requestError instanceof Error ? requestError.message : "Could not search flights.");
    }
  }, [adults, currency, routePlan, useTransferWhitelist]);

  return (
    <main className="min-h-screen pb-12">
      <section className="px-4 pt-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-5 flex items-center gap-3 text-ink">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-tide text-white shadow-panel">
              <PlaneTakeoff aria-hidden="true" size={22} />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-normal sm:text-3xl">Riga Flight Finder</h1>
              <p className="text-sm text-slate-600">
                Compare direct, open-jaw, and one self-transfer itineraries by raw ticket price.
              </p>
            </div>
          </div>
          <SearchForm isLoading={planState === "loading"} onSubmit={handlePlanRoutes} />
        </div>
      </section>

      <section className="px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-5 lg:grid-cols-[390px_minmax(0,1fr)]">
          <RoutePlanEditor
            disabled={planState === "loading" || searchState === "loading"}
            plan={routePlan}
            isLoading={planState === "loading"}
            onChange={setRoutePlan}
            onSearch={handleSearch}
            canSearch={canSearch}
            useTransferWhitelist={useTransferWhitelist}
            onUseTransferWhitelistChange={setUseTransferWhitelist}
          />
          <ResultsList
            data={results}
            error={error}
            isLoading={searchState === "loading"}
            onRetry={routePlan ? handleSearch : undefined}
          />
        </div>
      </section>
    </main>
  );
}
