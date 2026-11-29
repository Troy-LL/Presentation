const DEFAULT_PARTY_PORT = "1999";

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

const TUNNEL_HOST_SUFFIXES = [".trycloudflare.com", ".trycloudflare.net"];

export type PageConnectionContext = {
  hostname: string;
  host: string;
  protocol: "http:" | "https:";
};

export type PartySocketEndpoint = {
  host: string;
  protocol?: "ws" | "wss";
  viaProxy: boolean;
};

export function isLoopbackHostname(hostname: string): boolean {
  const bare = hostname.toLowerCase().split(":")[0] ?? "";
  if (LOOPBACK_HOSTS.has(bare)) {
    return true;
  }
  return bare.startsWith("127.");
}

export function isPrivateIpv4(hostname: string): boolean {
  const bare = hostname.toLowerCase().split(":")[0] ?? "";
  return (
    bare.startsWith("192.168.") ||
    bare.startsWith("10.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(bare)
  );
}

export function isTunnelHostname(hostname: string): boolean {
  const bare = hostname.toLowerCase();
  return TUNNEL_HOST_SUFFIXES.some((suffix) => bare.endsWith(suffix));
}

export function isPartyKitCloudHost(hostname: string): boolean {
  const bare = hostname.toLowerCase();
  return bare.endsWith(".partykit.dev") || bare === "partykit.dev";
}

export function isLocalPartyKitHost(hostname: string): boolean {
  return (
    !isPartyKitCloudHost(hostname) &&
    (isLoopbackHostname(hostname) || isPrivateIpv4(hostname))
  );
}

export function parsePartyKitHost(configured: string): { hostname: string; port: string } {
  const withoutScheme = configured.replace(/^https?:\/\//, "");
  const [hostname, port] = withoutScheme.split(":");
  return {
    hostname: hostname ?? "127.0.0.1",
    port: port ?? DEFAULT_PARTY_PORT
  };
}

function stripPartyKitHost(configured: string): string {
  return configured.replace(/^https?:\/\//, "");
}

export function needsSameOriginPartyProxy(
  page: PageConnectionContext,
  configuredHost: string
): boolean {
  if (isPartyKitCloudHost(configuredHost)) {
    return false;
  }

  if (!isLocalPartyKitHost(configuredHost)) {
    return false;
  }

  if (page.protocol === "https:") {
    return true;
  }

  if (isTunnelHostname(page.hostname)) {
    return true;
  }

  return false;
}

export function resolveDirectPartyKitHost(
  pageHostname: string,
  configuredHost: string,
  port: string
): string {
  if (configuredHost.toLowerCase() === pageHostname.toLowerCase()) {
    return `${configuredHost}:${port}`;
  }

  if (isLoopbackHostname(configuredHost)) {
    return `${pageHostname}:${port}`;
  }

  return `${configuredHost}:${port}`;
}

export function resolvePartySocketEndpoint(page: PageConnectionContext): PartySocketEndpoint {
  const configured = process.env.NEXT_PUBLIC_PARTYKIT_HOST ?? `127.0.0.1:${DEFAULT_PARTY_PORT}`;
  const { hostname: configuredHost, port } = parsePartyKitHost(configured);

  if (isPartyKitCloudHost(configuredHost)) {
    const cloudHost = stripPartyKitHost(configured);
    return { host: cloudHost, viaProxy: false };
  }

  if (needsSameOriginPartyProxy(page, configuredHost)) {
    return {
      host: page.host,
      protocol: page.protocol === "https:" ? "wss" : "ws",
      viaProxy: true
    };
  }

  return {
    host: resolveDirectPartyKitHost(page.hostname, configuredHost, port),
    viaProxy: false
  };
}

export function resolvePartyKitHost(pageHostname?: string | null): string {
  if (pageHostname) {
    return resolvePartySocketEndpoint({
      hostname: pageHostname,
      host: pageHostname,
      protocol: "http:"
    }).host;
  }

  return stripPartyKitHost(process.env.NEXT_PUBLIC_PARTYKIT_HOST ?? `127.0.0.1:${DEFAULT_PARTY_PORT}`);
}