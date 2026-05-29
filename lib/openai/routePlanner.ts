import OpenAI from "openai";
import { DEFAULT_EUROPEAN_TRANSFER_AIRPORTS } from "@/lib/airports/airportData";
import { sanitizeTransferAirports } from "@/lib/airports/whitelist";
import { routePlanSchema, type PlanRoutesRequest, type RoutePlan } from "@/lib/routing/types";

const routePlanJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "origin",
    "destinationAirports",
    "transferAirports",
    "arrivalDateStart",
    "arrivalDateEnd",
    "latestReturnDate",
    "minTripDays",
    "minSelfTransferHours",
    "maxTransferHours",
    "reasoningSummary"
  ],
  properties: {
    origin: { type: "string", pattern: "^[A-Z]{3}$" },
    destinationAirports: {
      type: "array",
      minItems: 1,
      items: { type: "string", pattern: "^[A-Z]{3}$" }
    },
    transferAirports: {
      type: "array",
      items: { type: "string", pattern: "^[A-Z]{3}$" }
    },
    arrivalDateStart: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    arrivalDateEnd: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    latestReturnDate: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    minTripDays: { type: "integer", minimum: 1, maximum: 60 },
    minSelfTransferHours: { type: "number", minimum: 1, maximum: 48 },
    maxTransferHours: { type: "number", minimum: 1, maximum: 72 },
    reasoningSummary: { type: "string", minLength: 1, maxLength: 700 }
  }
} as const;

export function deterministicRoutePlan(input: PlanRoutesRequest, reason?: string): RoutePlan {
  const manualOrDefault =
    input.transferAirports.length > 0
      ? input.transferAirports
      : [...DEFAULT_EUROPEAN_TRANSFER_AIRPORTS];
  const transferAirports = sanitizeTransferAirports(
    manualOrDefault,
    input.origin,
    input.destinationAirports
  );

  return routePlanSchema.parse({
    origin: input.origin,
    destinationAirports: input.destinationAirports,
    transferAirports,
    arrivalDateStart: input.arrivalDateStart,
    arrivalDateEnd: input.arrivalDateEnd,
    latestReturnDate: input.latestReturnDate,
    minTripDays: input.minTripDays,
    minSelfTransferHours: input.minSelfTransferHours,
    maxTransferHours: input.maxTransferHours,
    reasoningSummary:
      reason ??
      "Using a deterministic European transfer shortlist focused on major and low-cost hubs between Riga and the requested destination area."
  });
}

export function parseModelRoutePlanOrFallback(
  input: PlanRoutesRequest,
  modelOutput: string
): RoutePlan {
  try {
    const parsed = JSON.parse(modelOutput) as unknown;
    const plan = routePlanSchema.parse(parsed);
    return {
      ...plan,
      transferAirports: sanitizeTransferAirports(
        plan.transferAirports,
        plan.origin,
        plan.destinationAirports
      )
    };
  } catch {
    return deterministicRoutePlan(input, "GPT route output was invalid, so a deterministic European transfer shortlist was used.");
  }
}

export async function planRouteSearch(input: PlanRoutesRequest): Promise<RoutePlan> {
  if (input.transferAirports.length > 0) {
    return deterministicRoutePlan(
      input,
      "Using the manually supplied transfer-airport whitelist after validation and absurd-route filtering."
    );
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return deterministicRoutePlan(input, "OPENAI_API_KEY is not configured, so the deterministic European shortlist was used.");
  }

  const client = new OpenAI({ apiKey });

  try {
    const response = await client.responses.create({
      model: process.env.OPENAI_ROUTE_MODEL ?? "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content:
            "You plan flight-search route whitelists only. Do not call flight APIs. Return JSON only. Prefer plausible European transfer hubs and low-cost routing logic. Exclude absurd regions for Riga-Europe leisure trips."
        },
        {
          role: "user",
          content: JSON.stringify({
            origin: input.origin,
            destinationAirports: input.destinationAirports,
            arrivalDateStart: input.arrivalDateStart,
            arrivalDateEnd: input.arrivalDateEnd,
            latestReturnDate: input.latestReturnDate,
            minTripDays: input.minTripDays,
            minSelfTransferHours: input.minSelfTransferHours,
            maxTransferHours: input.maxTransferHours,
            adults: input.adults,
            currency: input.currency
          })
        }
      ],
      text: {
        format: {
          type: "json_schema",
          name: "route_plan",
          strict: true,
          schema: routePlanJsonSchema
        }
      }
    });

    return parseModelRoutePlanOrFallback(input, response.output_text);
  } catch {
    return deterministicRoutePlan(input, "GPT route planning failed, so the deterministic European shortlist was used.");
  }
}
