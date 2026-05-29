import {
  AIRPORTS,
  DEFAULT_EUROPEAN_TRANSFER_AIRPORTS,
  getAirportInfo
} from "@/lib/airports/airportData";

export function normalizeAirportCode(value: string): string {
  return value.trim().toUpperCase();
}

export function normalizeAirportList(input: string | string[]): string[] {
  const values = Array.isArray(input) ? input : input.split(/[\s,;]+/);
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const value of values) {
    const code = normalizeAirportCode(value);
    if (/^[A-Z]{3}$/.test(code) && !seen.has(code)) {
      seen.add(code);
      normalized.push(code);
    }
  }

  return normalized;
}

export function isReasonableTransferAirport(
  code: string,
  origin: string,
  destinationAirports: string[]
): boolean {
  const normalized = normalizeAirportCode(code);
  const airport = getAirportInfo(normalized);

  if (!airport || airport.region !== "Europe") {
    return false;
  }

  if (normalized === normalizeAirportCode(origin)) {
    return false;
  }

  return !destinationAirports.map(normalizeAirportCode).includes(normalized);
}

export function sanitizeTransferAirports(
  transferAirports: string[],
  origin: string,
  destinationAirports: string[],
  fallback: readonly string[] = DEFAULT_EUROPEAN_TRANSFER_AIRPORTS
): string[] {
  const preferred = normalizeAirportList(transferAirports);
  const cleaned = preferred.filter((code) =>
    isReasonableTransferAirport(code, origin, destinationAirports)
  );

  if (cleaned.length > 0) {
    return cleaned;
  }

  return normalizeAirportList([...fallback]).filter((code) =>
    isReasonableTransferAirport(code, origin, destinationAirports)
  );
}

export function airportExists(code: string): boolean {
  return Boolean(AIRPORTS[normalizeAirportCode(code)]);
}
