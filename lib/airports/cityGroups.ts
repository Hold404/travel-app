export const CITY_GROUPS: Record<string, string[]> = {
  BRUSSELS: ["BRU", "CRL"],
  LONDON: ["STN", "LTN"],
  MILAN: ["MXP", "BGY"],
  PARIS: ["CDG", "BVA"],
  ROME: ["FCO", "CIA"],
  WARSAW: ["WAW", "WMI"]
};

export function getCityGroupForAirport(code: string): string | undefined {
  const normalized = code.toUpperCase();
  return Object.entries(CITY_GROUPS).find(([, airports]) => airports.includes(normalized))?.[0];
}

export function airportsShareCityGroup(first: string, second: string): boolean {
  const firstGroup = getCityGroupForAirport(first);
  return Boolean(firstGroup && firstGroup === getCityGroupForAirport(second));
}
