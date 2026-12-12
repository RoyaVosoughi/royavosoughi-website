import "server-only";

export function getClientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (!forwarded) return null;
  // Capped: an oversized value would not fit the rate_limit_hits index, and the hit would be lost.
  return forwarded.split(",")[0]?.trim().slice(0, 64) || null;
}
