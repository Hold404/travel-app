"use client";

import { AlertTriangle, Loader2, RotateCw } from "lucide-react";
import { FlightCard } from "@/components/FlightCard";
import type { SearchFlightsResponse } from "@/lib/routing/types";

type ResultsListProps = {
  data: SearchFlightsResponse | null;
  error: string | null;
  isLoading: boolean;
  onRetry?: () => void;
};

export function ResultsList({ data, error, isLoading, onRetry }: ResultsListProps) {
  if (isLoading) {
    return (
      <section className="rounded-lg bg-white p-5 shadow-panel ring-1 ring-slate-200" aria-live="polite">
        <div className="flex items-center gap-3 text-slate-700">
          <Loader2 className="animate-spin text-tide" size={20} aria-hidden="true" />
          <p className="font-medium">Searching one-way legs and composing feasible trips...</p>
        </div>
        <div className="mt-5 space-y-4">
          <div className="h-36 rounded-md bg-slate-100" />
          <div className="h-36 rounded-md bg-slate-100" />
          <div className="h-36 rounded-md bg-slate-100" />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section
        className="rounded-lg border border-red-200 bg-red-50 p-5 text-red-900 shadow-panel"
        role="alert"
        data-testid="error-state"
      >
        <div className="flex gap-3">
          <AlertTriangle aria-hidden="true" size={22} />
          <div>
            <h2 className="font-semibold">Search failed</h2>
            <p className="mt-1 text-sm">{error}</p>
            {onRetry ? (
              <button
                className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-md bg-red-700 px-4 font-semibold text-white hover:bg-red-800"
                type="button"
                onClick={onRetry}
              >
                <RotateCw aria-hidden="true" size={16} />
                Retry
              </button>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="rounded-lg bg-white p-5 shadow-panel ring-1 ring-slate-200">
        <h2 className="text-lg font-semibold text-ink">Results</h2>
        <p className="mt-2 text-sm text-slate-600">
          Results will appear here after route planning and flight search.
        </p>
      </section>
    );
  }

  if (data.results.length === 0) {
    return (
      <section className="rounded-lg bg-white p-5 shadow-panel ring-1 ring-slate-200" data-testid="empty-state">
        <h2 className="text-lg font-semibold text-ink">No feasible trips found</h2>
        <p className="mt-2 text-sm text-slate-600">
          Try widening the arrival window, increasing transfer time, or adding more transfer airports.
        </p>
        {data.warnings.length > 0 ? (
          <p className="mt-3 text-xs text-amber-700">{data.warnings.length} provider warnings were recorded.</p>
        ) : null}
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="rounded-lg bg-white p-5 shadow-panel ring-1 ring-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">Cheapest feasible trips</h2>
            <p className="mt-1 text-sm text-slate-600">
              {data.results.length} ranked itineraries from {data.searchedLegs} one-way searches.
            </p>
          </div>
          {data.benchmark ? (
            <div className="rounded-md bg-slate-50 px-4 py-3 text-right">
              <p className="text-xs font-medium uppercase text-slate-500">Best direct/open-jaw benchmark</p>
              <p className="text-lg font-bold text-ink">
                {data.benchmark.totalPrice.toFixed(0)} {data.benchmark.currency}
              </p>
            </div>
          ) : null}
        </div>
        {data.cheapestSelfTransferSaving ? (
          <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">
            Cheapest self-transfer saves {data.cheapestSelfTransferSaving.toFixed(0)} {data.results[0]?.currency} versus the direct/open-jaw benchmark.
          </p>
        ) : null}
        {data.warnings.length > 0 ? <Warnings warnings={data.warnings} /> : null}
      </div>

      <div className="space-y-4" data-testid="results-list">
        {data.results.map((trip) => (
          <FlightCard key={trip.id} trip={trip} />
        ))}
      </div>
    </section>
  );
}

function Warnings({ warnings }: { warnings: string[] }) {
  const visibleWarnings = warnings.slice(0, 3);
  const remaining = warnings.length - visibleWarnings.length;

  return (
    <div className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
      <p className="font-semibold">{warnings.length} provider warnings were recorded.</p>
      <ul className="mt-1 space-y-1">
        {visibleWarnings.map((warning) => (
          <li key={warning}>{warning}</li>
        ))}
      </ul>
      {remaining > 0 ? <p className="mt-1">Plus {remaining} more.</p> : null}
    </div>
  );
}
