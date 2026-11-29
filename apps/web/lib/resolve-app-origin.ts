function normalizeOrigin(origin: string): string {
  return origin.replace(/\/$/, "");
}

function isLikelyHttpHost(host: string): boolean {
  const hostname = host.split(":")[0]?.toLowerCase() ?? "";
  return (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)
  );
}

function originFromHost(host: string, protoHint?: string | null): string {
  const trimmedHost = host.split(",")[0]?.trim() ?? "";
  const proto =
    protoHint?.split(",")[0]?.trim() ||
    (isLikelyHttpHost(trimmedHost) ? "http" : "https");
  return normalizeOrigin(`${proto}://${trimmedHost}`);
}

export function resolveAppOrigin(requestHeaders: Headers): string {
  const originHeader = requestHeaders.get("origin");
  if (originHeader) {
    return normalizeOrigin(originHeader);
  }

  const forwardedHost = requestHeaders.get("x-forwarded-host");
  if (forwardedHost) {
    return originFromHost(forwardedHost, requestHeaders.get("x-forwarded-proto"));
  }

  const host = requestHeaders.get("host");
  if (host) {
    return originFromHost(host, requestHeaders.get("x-forwarded-proto"));
  }

  if (process.env.NEXT_PUBLIC_APP_URL) {
    return normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL);
  }

  if (process.env.VERCEL_URL) {
    return normalizeOrigin(`https://${process.env.VERCEL_URL}`);
  }

  return "https://hostingwiththelocals.vercel.app";
}

export function buildJoinUrl(origin: string, sessionCode: string): string {
  const base = origin.replace(/\/$/, "");
  const code = sessionCode.trim().toUpperCase();
  return `${base}/join?code=${code}`;
}