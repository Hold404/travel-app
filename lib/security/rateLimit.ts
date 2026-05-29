type RateLimitOptions = {
  key: string;
  limit: number;
  windowMs: number;
};

const buckets = new Map<string, number[]>();

export function checkRateLimit({ key, limit, windowMs }: RateLimitOptions): boolean {
  const now = Date.now();
  const fresh = (buckets.get(key) ?? []).filter((timestamp) => now - timestamp < windowMs);

  if (fresh.length >= limit) {
    buckets.set(key, fresh);
    return false;
  }

  fresh.push(now);
  buckets.set(key, fresh);
  return true;
}

export function rateLimitKeyFromRequest(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}
