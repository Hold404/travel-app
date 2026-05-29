import { z } from "zod";

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.")
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)), "Invalid date.");

export const isoDateTimeSchema = z
  .string()
  .datetime({ offset: true })
  .refine((value) => !Number.isNaN(Date.parse(value)), "Invalid datetime.");

export const iataCodeSchema = z.preprocess(
  (value) => (typeof value === "string" ? value.trim().toUpperCase() : value),
  z.string().regex(/^[A-Z]{3}$/, "Use a 3-letter IATA code.")
);

const airportArraySchema = z
  .array(iataCodeSchema)
  .min(1)
  .transform((codes) => Array.from(new Set(codes)));

const transferArraySchema = z.array(iataCodeSchema).transform((codes) => Array.from(new Set(codes)));

export const routePlanSchema = z
  .object({
    origin: iataCodeSchema,
    destinationAirports: airportArraySchema,
    transferAirports: transferArraySchema,
    arrivalDateStart: isoDateSchema,
    arrivalDateEnd: isoDateSchema,
    latestReturnDate: isoDateSchema,
    minTripDays: z.number().int().min(1).max(60),
    minSelfTransferHours: z.number().min(1).max(48),
    maxTransferHours: z.number().min(1).max(72),
    reasoningSummary: z.string().min(1).max(700)
  })
  .superRefine((value, context) => {
    if (value.arrivalDateStart > value.arrivalDateEnd) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["arrivalDateEnd"],
        message: "Arrival end date must be on or after the start date."
      });
    }

    if (value.arrivalDateEnd > value.latestReturnDate) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["latestReturnDate"],
        message: "Latest return date must be on or after the arrival window."
      });
    }

    if (value.minSelfTransferHours > value.maxTransferHours) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["maxTransferHours"],
        message: "Maximum transfer time must be at least the minimum transfer time."
      });
    }
  });

export type RoutePlan = z.infer<typeof routePlanSchema>;

export const planRoutesRequestSchema = z
  .object({
    origin: iataCodeSchema,
    destinationAirports: airportArraySchema,
    arrivalDateStart: isoDateSchema,
    arrivalDateEnd: isoDateSchema,
    latestReturnDate: isoDateSchema,
    minTripDays: z.number().int().min(1).max(60),
    transferAirports: z.array(iataCodeSchema).optional().default([]),
    maxTransferHours: z.number().min(1).max(72).default(36),
    minSelfTransferHours: z.number().min(1).max(48).default(3),
    adults: z.number().int().min(1).max(9).default(1),
    currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/).default("EUR")
  })
  .superRefine((value, context) => {
    if (value.arrivalDateStart > value.arrivalDateEnd) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["arrivalDateEnd"],
        message: "Arrival end date must be on or after the start date."
      });
    }

    if (value.arrivalDateEnd > value.latestReturnDate) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["latestReturnDate"],
        message: "Latest return date must be on or after the arrival window."
      });
    }
  });

export type PlanRoutesRequest = z.infer<typeof planRoutesRequestSchema>;

export const searchFlightsRequestSchema = z.object({
  plan: routePlanSchema,
  useTransferWhitelist: z.boolean().default(true),
  adults: z.number().int().min(1).max(9).default(1),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/).default("EUR")
});

export type SearchFlightsRequest = z.infer<typeof searchFlightsRequestSchema>;

export const searchFormSchema = z
  .object({
    origin: z.string().trim().min(3).max(3).regex(/^[a-zA-Z]{3}$/),
    destinationAirportsText: z
      .string()
      .min(3)
      .refine((value) => value.split(/[\s,;]+/).filter(Boolean).every((code) => /^[a-zA-Z]{3}$/.test(code)), {
        message: "Use comma or space separated IATA codes."
      }),
    arrivalDateStart: isoDateSchema,
    arrivalDateEnd: isoDateSchema,
    latestReturnDate: isoDateSchema,
    minTripDays: z.number().int().min(1).max(60),
    transferAirportsText: z.string().optional(),
    maxTransferHours: z.number().min(1).max(72),
    minSelfTransferHours: z.number().min(1).max(48),
    adults: z.number().int().min(1).max(9),
    currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/)
  })
  .superRefine((value, context) => {
    if (value.arrivalDateStart > value.arrivalDateEnd) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["arrivalDateEnd"],
        message: "Arrival end date must be on or after the start date."
      });
    }

    if (value.arrivalDateEnd > value.latestReturnDate) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["latestReturnDate"],
        message: "Latest return date must be on or after the arrival window."
      });
    }

    if (value.minSelfTransferHours > value.maxTransferHours) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["maxTransferHours"],
        message: "Maximum transfer time must be at least the minimum transfer time."
      });
    }
  });

export type SearchFormValues = z.infer<typeof searchFormSchema>;

export const searchOneWayParamsSchema = z.object({
  origin: iataCodeSchema,
  destination: iataCodeSchema,
  departureDate: isoDateSchema,
  adults: z.number().int().min(1).max(9),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/)
});

export type SearchOneWayParams = z.infer<typeof searchOneWayParamsSchema>;

export const flightLegSchema = z
  .object({
    id: z.string().min(1),
    provider: z.string().min(1),
    origin: iataCodeSchema,
    destination: iataCodeSchema,
    departureAt: isoDateTimeSchema,
    arrivalAt: isoDateTimeSchema,
    priceAmount: z.number().nonnegative(),
    currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
    carrier: z.string().optional(),
    flightNumber: z.string().optional(),
    stops: z.number().int().min(0).optional(),
    bookingUrl: z.string().url().optional(),
    raw: z.unknown().optional()
  })
  .superRefine((value, context) => {
    if (Date.parse(value.departureAt) >= Date.parse(value.arrivalAt)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["arrivalAt"],
        message: "Arrival must be after departure."
      });
    }
  });

export type FlightLeg = z.infer<typeof flightLegSchema>;

export const itineraryCandidateSchema = z.object({
  id: z.string(),
  side: z.enum(["outbound", "return"]),
  kind: z.enum(["direct", "self-transfer"]),
  legs: z.array(flightLegSchema).min(1).max(2),
  origin: iataCodeSchema,
  destination: iataCodeSchema,
  departureAt: isoDateTimeSchema,
  arrivalAt: isoDateTimeSchema,
  priceAmount: z.number().nonnegative(),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
  transferAirports: z.array(iataCodeSchema),
  providers: z.array(z.string())
});

export type ItineraryCandidate = z.infer<typeof itineraryCandidateSchema>;

export const tripResultSchema = z.object({
  id: z.string(),
  rank: z.number().int().positive(),
  totalPrice: z.number().nonnegative(),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
  routeType: z.enum(["direct", "open-jaw", "self-transfer", "self-transfer open-jaw"]),
  outbound: itineraryCandidateSchema,
  return: itineraryCandidateSchema,
  arrivalAirport: iataCodeSchema,
  returnAirport: iataCodeSchema,
  tripLengthDays: z.number().int().nonnegative(),
  totalLegs: z.number().int().min(2).max(4),
  providers: z.array(z.string()),
  hasSelfTransfer: z.boolean(),
  isOpenJaw: z.boolean(),
  savingVsBenchmark: z.number().positive().optional()
});

export type TripResult = z.infer<typeof tripResultSchema>;

export const searchFlightsResponseSchema = z.object({
  results: z.array(tripResultSchema),
  benchmark: tripResultSchema.optional(),
  cheapestSelfTransferSaving: z.number().positive().optional(),
  searchedLegs: z.number().int().nonnegative(),
  warnings: z.array(z.string())
});

export type SearchFlightsResponse = z.infer<typeof searchFlightsResponseSchema>;
