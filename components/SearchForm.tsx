"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Sparkles } from "lucide-react";
import { searchFormSchema, type SearchFormValues } from "@/lib/routing/types";

type SearchFormProps = {
  isLoading: boolean;
  onSubmit: (values: SearchFormValues) => void | Promise<void>;
};

const defaultValues: SearchFormValues = {
  origin: "RIX",
  destinationAirportsText: "NCE, MRS, TLS, BOD",
  arrivalDateStart: "2026-07-21",
  arrivalDateEnd: "2026-07-24",
  latestReturnDate: "2026-08-01",
  minTripDays: 6,
  transferAirportsText: "",
  maxTransferHours: 36,
  minSelfTransferHours: 3,
  adults: 1,
  currency: "EUR"
};

export function SearchForm({ isLoading, onSubmit }: SearchFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<SearchFormValues>({
    resolver: zodResolver(searchFormSchema),
    defaultValues,
    mode: "onBlur"
  });

  return (
    <form
      className="rounded-lg bg-white p-4 shadow-panel ring-1 ring-slate-200 sm:p-5"
      onSubmit={handleSubmit(onSubmit)}
      aria-label="Flight search"
    >
      <div className="grid gap-4 lg:grid-cols-12">
        <Field label="Origin" error={errors.origin?.message} className="lg:col-span-2">
          <input
            {...register("origin")}
            className="h-11 w-full rounded-md border border-slate-300 px-3 font-semibold uppercase text-ink"
            autoComplete="off"
            aria-label="Origin airport"
          />
        </Field>

        <Field
          label="Destination airports"
          error={errors.destinationAirportsText?.message}
          className="lg:col-span-4"
        >
          <input
            {...register("destinationAirportsText")}
            className="h-11 w-full rounded-md border border-slate-300 px-3 uppercase text-ink"
            autoComplete="off"
            aria-label="Destination airports"
          />
        </Field>

        <Field label="Arrival from" error={errors.arrivalDateStart?.message} className="lg:col-span-2">
          <input
            {...register("arrivalDateStart")}
            className="h-11 w-full rounded-md border border-slate-300 px-3 text-ink"
            type="date"
            aria-label="Arrival date start"
          />
        </Field>

        <Field label="Arrival to" error={errors.arrivalDateEnd?.message} className="lg:col-span-2">
          <input
            {...register("arrivalDateEnd")}
            className="h-11 w-full rounded-md border border-slate-300 px-3 text-ink"
            type="date"
            aria-label="Arrival date end"
          />
        </Field>

        <Field label="Latest return" error={errors.latestReturnDate?.message} className="lg:col-span-2">
          <input
            {...register("latestReturnDate")}
            className="h-11 w-full rounded-md border border-slate-300 px-3 text-ink"
            type="date"
            aria-label="Latest return date"
          />
        </Field>

        <Field label="Min trip days" error={errors.minTripDays?.message} className="lg:col-span-2">
          <input
            {...register("minTripDays", { valueAsNumber: true })}
            className="h-11 w-full rounded-md border border-slate-300 px-3 text-ink"
            type="number"
            min={1}
            aria-label="Minimum trip length"
          />
        </Field>

        <Field
          label="Transfer whitelist"
          error={errors.transferAirportsText?.message}
          className="lg:col-span-4"
        >
          <input
            {...register("transferAirportsText")}
            className="h-11 w-full rounded-md border border-slate-300 px-3 uppercase text-ink"
            placeholder="Optional, e.g. MXP BER VIE"
            autoComplete="off"
            aria-label="Optional transfer airport whitelist"
          />
        </Field>

        <Field label="Max transfer hours" error={errors.maxTransferHours?.message} className="lg:col-span-2">
          <input
            {...register("maxTransferHours", { valueAsNumber: true })}
            className="h-11 w-full rounded-md border border-slate-300 px-3 text-ink"
            type="number"
            min={1}
            aria-label="Maximum transfer hours"
          />
        </Field>

        <Field
          label="Min self-transfer hours"
          error={errors.minSelfTransferHours?.message}
          className="lg:col-span-2"
        >
          <input
            {...register("minSelfTransferHours", { valueAsNumber: true })}
            className="h-11 w-full rounded-md border border-slate-300 px-3 text-ink"
            type="number"
            min={1}
            aria-label="Minimum self-transfer hours"
          />
        </Field>

        <Field label="Passengers" error={errors.adults?.message} className="lg:col-span-1">
          <input
            {...register("adults", { valueAsNumber: true })}
            className="h-11 w-full rounded-md border border-slate-300 px-3 text-ink"
            type="number"
            min={1}
            max={9}
            aria-label="Passenger count"
          />
        </Field>

        <Field label="Currency" error={errors.currency?.message} className="lg:col-span-1">
          <input
            {...register("currency")}
            className="h-11 w-full rounded-md border border-slate-300 px-3 uppercase text-ink"
            aria-label="Currency"
            autoComplete="off"
          />
        </Field>
      </div>

      <div className="mt-5 flex justify-end">
        <button
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-tide px-5 py-2.5 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
          type="submit"
          disabled={isLoading}
        >
          {isLoading ? <Loader2 aria-hidden="true" className="animate-spin" size={18} /> : <Sparkles aria-hidden="true" size={18} />}
          Plan routes with GPT
        </button>
      </div>
    </form>
  );
}

function Field({
  children,
  className,
  error,
  label
}: {
  children: React.ReactNode;
  className?: string;
  error?: string;
  label: string;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs font-medium text-red-700">{error}</span> : null}
    </label>
  );
}
