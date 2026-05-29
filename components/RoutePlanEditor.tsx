"use client";

import { useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import { normalizeAirportCode, normalizeAirportList } from "@/lib/airports/whitelist";
import type { RoutePlan } from "@/lib/routing/types";

type RoutePlanEditorProps = {
  plan: RoutePlan | null;
  disabled: boolean;
  isLoading: boolean;
  canSearch: boolean;
  useTransferWhitelist: boolean;
  onChange: (plan: RoutePlan) => void;
  onSearch: () => void;
  onUseTransferWhitelistChange: (enabled: boolean) => void;
};

export function RoutePlanEditor({
  plan,
  disabled,
  isLoading,
  canSearch,
  useTransferWhitelist,
  onChange,
  onSearch,
  onUseTransferWhitelistChange
}: RoutePlanEditorProps) {
  const [draft, setDraft] = useState("");

  if (isLoading) {
    return (
      <aside className="rounded-lg bg-white p-5 shadow-panel ring-1 ring-slate-200" aria-live="polite">
        <div className="flex items-center gap-3 text-slate-700">
          <Loader2 className="animate-spin text-tide" size={20} aria-hidden="true" />
          <p className="font-medium">Planning feasible route airports...</p>
        </div>
        <div className="mt-5 space-y-3">
          <div className="h-10 rounded-md bg-slate-100" />
          <div className="h-10 rounded-md bg-slate-100" />
          <div className="h-24 rounded-md bg-slate-100" />
        </div>
      </aside>
    );
  }

  if (!plan) {
    return (
      <aside className="rounded-lg bg-white p-5 shadow-panel ring-1 ring-slate-200">
        <h2 className="text-lg font-semibold text-ink">Route plan</h2>
        <p className="mt-2 text-sm text-slate-600">
          Generate a transfer-airport shortlist before searching ticket combinations.
        </p>
      </aside>
    );
  }

  function removeTransfer(code: string) {
    if (!plan) {
      return;
    }

    onChange({
      ...plan,
      transferAirports: plan.transferAirports.filter((airport) => airport !== code)
    });
  }

  function addTransfer() {
    if (!plan) {
      return;
    }

    const additions = normalizeAirportList(draft);
    if (additions.length === 0) {
      return;
    }

    onChange({
      ...plan,
      transferAirports: normalizeAirportList([...plan.transferAirports, ...additions])
    });
    setDraft("");
  }

  return (
    <aside className="rounded-lg bg-white p-5 shadow-panel ring-1 ring-slate-200">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">Route plan</h2>
          <p className="mt-1 text-sm text-slate-600" data-testid="reasoning-summary">
            {plan.reasoningSummary}
          </p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <Metric label="Origin" value={plan.origin} />
        <Metric label="Destinations" value={plan.destinationAirports.join(", ")} />
        <Metric label="Arrival" value={`${plan.arrivalDateStart} to ${plan.arrivalDateEnd}`} />
        <Metric label="Return by" value={plan.latestReturnDate} />
      </dl>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Transfer whitelist</h3>
            <p className="text-xs text-slate-500">
              {useTransferWhitelist
                ? `${plan.transferAirports.length} airports used for self-transfer search`
                : "Off: searching direct and open-jaw only"}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={useTransferWhitelist}
            data-testid="transfer-whitelist-switch"
            disabled={disabled}
            onClick={() => onUseTransferWhitelistChange(!useTransferWhitelist)}
            className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition disabled:cursor-not-allowed disabled:opacity-50 ${
              useTransferWhitelist ? "bg-tide" : "bg-slate-300"
            }`}
          >
            <span className="sr-only">Use transfer whitelist</span>
            <span
              className={`h-6 w-6 rounded-full bg-white shadow transition ${
                useTransferWhitelist ? "translate-x-6" : "translate-x-0"
              }`}
            />
          </button>
        </div>
        {plan.transferAirports.length > 0 ? (
          <div
            className={`flex flex-wrap gap-2 ${useTransferWhitelist ? "" : "opacity-55"}`}
            data-testid="transfer-chip-list"
          >
            {plan.transferAirports.map((code) => (
              <span
                className="inline-flex min-h-9 items-center gap-1 rounded-full bg-blue-50 px-3 text-sm font-semibold text-tide ring-1 ring-blue-100"
                key={code}
              >
                {code}
                <button
                  type="button"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full hover:bg-blue-100 disabled:opacity-50"
                  onClick={() => removeTransfer(code)}
                  disabled={disabled || !useTransferWhitelist}
                  aria-label={`Remove ${code}`}
                >
                  <X aria-hidden="true" size={14} />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="rounded-md bg-slate-50 p-3 text-sm text-slate-600">No transfer airports selected.</p>
        )}

        <div className="mt-3 flex gap-2">
          <input
            className="h-11 min-w-0 flex-1 rounded-md border border-slate-300 px-3 uppercase text-ink"
            value={draft}
            onChange={(event) => setDraft(normalizeAirportCode(event.target.value))}
            placeholder="Add IATA"
            maxLength={24}
            aria-label="Add transfer airport"
            disabled={disabled || !useTransferWhitelist}
          />
          <button
            type="button"
            className="min-h-11 rounded-md border border-slate-300 px-4 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={addTransfer}
            disabled={disabled || !useTransferWhitelist}
          >
            Add
          </button>
        </div>
      </div>

      <button
        className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-ink px-5 py-2.5 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
        type="button"
        disabled={!canSearch}
        onClick={onSearch}
      >
        <Search aria-hidden="true" size={18} />
        Search cheapest flights
      </button>
    </aside>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-slate-50 p-3">
      <dt className="text-xs font-medium uppercase text-slate-500">{label}</dt>
      <dd className="mt-1 font-semibold text-ink">{value}</dd>
    </div>
  );
}
