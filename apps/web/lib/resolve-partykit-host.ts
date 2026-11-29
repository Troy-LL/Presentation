const DEFAULT_PARTY_PORT = "1999";

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

export function isLoopbackHostname(hostname: string): boolean {
  const bare = hostname.toLowerCase().split(":")[0] ?? "";
  if (LOOPBACK_HOSTS.has(bare)) {
    return true;
  }
  return bare.startsWith("127.");
}

export function isPartyKitCloudHost(hostname: string): boolean {
  const bare = hostname.toLowerCase();
  return bare.endsWith(".partykit.dev") || bare === "partykit.dev";
}

export function parsePartyKitHost(configured: string): { hostname: string; port: string } {
  const withoutScheme = configured.replace(/^https?:\/\//, "");
  const [hostname, port] = withoutScheme.split(":");
  return {
    hostname: hostname ?? "127.0.0.1",
    port: port ?? DEFAULT_PARTY_PORT
  };
}

export function resolvePartyKitHost(pageHostname?: string | null): string {
  const configured = process.env.NEXT_PUBLIC_PARTYKIT_HOST ?? `127.0.0.1:${DEFAULT_PARTY_PORT}`;
  const { hostname: configuredHost, port } = parsePartyKitHost(configured);
  const pageHost = pageHostname?.split(":")[0]?.trim() || null;

  if (isPartyKitCloudHost(configuredHost)) {
    return configured.includes(":") ? configured.replace(/^https?:\/\//, "") : configuredHost;
  }

  if (
    pageHost &&
    !isLoopbackHostname(pageHost) &&
    (isLoopbackHostname(configuredHost) || configuredHost.toLowerCase() !== pageHost.toLowerCase())
  ) {
    return `${pageHost}:${port}`;
  }

  return configured.replace(/^https?:\/\//, "");
}