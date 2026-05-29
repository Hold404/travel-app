"use client";

import { AlertTriangle, ArrowRight, ExternalLink, MapPinned } from "lucide-react";
import type { FlightLeg, ItineraryCandidate, TripResult } from "@/lib/routing/types";

export function FlightCard({ trip }: { trip: TripResult }) {
  return (
    <article
      className="rounded-lg bg-white p-5 shadow-panel ring-1 ring-slate-200"
      data-testid="flight-card"
      data-price={trip.totalPrice}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">
            {trip.rank}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xl font-bold text-ink">
                {trip.totalPrice.toFixed(0)} {trip.currency}
              </h3>
              <Badge>{trip.routeType}</Badge>
              {trip.hasSelfTransfer ? (
                <Badge tone="warning" testId="self-transfer-warning">
                  <AlertTriangle aria-hidden="true" size={14} />
                  self-transfer
                </Badge>
              ) : null}
              {trip.isOpenJaw ? (
                <Badge tone="info" testId="open-jaw-badge">
                  <MapPinned aria-hidden="true" size={14} />
                  open-jaw
                </Badge>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Arrive {trip.arrivalAirport}, return from {trip.returnAirport}. Trip length {trip.tripLengthDays} days.
            </p>
          </div>
        </div>

        <div className="text-right text-sm text-slate-600">
          <p className="font-semibold text-ink">{trip.totalLegs} flight legs</p>
          <p>{trip.providers.join(", ")}</p>
          {trip.savingVsBenchmark ? (
            <p className="mt-1 font-semibold text-emerald-700">
              Saves {trip.savingVsBenchmark.toFixed(0)} {trip.currency}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <ItinerarySection title="Outbound" candidate={trip.outbound} />
        <ItinerarySection title="Return" candidate={trip.return} />
      </div>
    </article>
  );
}

function ItinerarySection({ candidate, title }: { candidate: ItineraryCandidate; title: string }) {
  return (
    <section className="rounded-md border border-slate-200 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h4 className="font-semibold text-ink">{title}</h4>
        <span className="text-xs font-medium uppercase text-slate-500">{candidate.kind}</span>
      </div>
      <div className="space-y-3">
        {candidate.legs.map((leg) => (
          <LegRow key={leg.id} leg={leg} />
        ))}
      </div>
    </section>
  );
}

function LegRow({ leg }: { leg: FlightLeg }) {
  return (
    <div className="rounded-md bg-slate-50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-semibold text-ink">
          <span>{leg.origin}</span>
          <ArrowRight aria-hidden="true" size={16} />
          <span>{leg.destination}</span>
        </div>
        <div className="text-sm font-semibold text-ink">
          {leg.priceAmount.toFixed(0)} {leg.currency}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
        <p>
          {formatDateTime(leg.departureAt)} to {formatDateTime(leg.arrivalAt)}
        </p>
        <p>
          {leg.carrier ?? "Carrier"} {leg.flightNumber ?? ""}
        </p>
      </div>
      {leg.bookingUrl ? (
        <a
          className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-tide hover:text-blue-700"
          href={leg.bookingUrl}
          target="_blank"
          rel="noreferrer"
        >
          Booking link
          <ExternalLink aria-hidden="true" size={14} />
        </a>
      ) : null}
    </div>
  );
}

function Badge({
  children,
  tone = "neutral",
  testId
}: {
  children: React.ReactNode;
  tone?: "neutral" | "warning" | "info";
  testId?: string;
}) {
  const classes = {
    neutral: "bg-slate-100 text-slate-700 ring-slate-200",
    warning: "bg-amber-50 text-amber-800 ring-amber-200",
    info: "bg-blue-50 text-tide ring-blue-100"
  };

  return (
    <span
      className={`inline-flex min-h-7 items-center gap-1 rounded-full px-2.5 text-xs font-semibold ring-1 ${classes[tone]}`}
      data-testid={testId}
    >
      {children}
    </span>
  );
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC"
  }).format(new Date(value));
}
