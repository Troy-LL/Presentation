import type { NextConfig } from "next";

function partyKitProxyTarget(): string {
  const configured =
    process.env.PARTYKIT_SERVER_URL ??
    process.env.NEXT_PUBLIC_PARTYKIT_HOST ??
    "http://127.0.0.1:1999";

  if (configured.startsWith("http://") || configured.startsWith("https://")) {
    return configured.replace(/\/$/, "");
  }

  const host = configured.replace(/^https?:\/\//, "");
  const proto =
    host.startsWith("127.0.0.1") || host.startsWith("localhost") || host.startsWith("192.168.")
      ? "http"
      : "https";
  return `${proto}://${host}`.replace(/\/$/, "");
}

const nextConfig: NextConfig = {
  transpilePackages: ["@interactive-presentation/types"],
  async rewrites() {
    const partyTarget = partyKitProxyTarget();
    return [
      {
        source: "/parties/:path*",
        destination: `${partyTarget}/parties/:path*`
      }
    ];
  }
};

export default nextConfig;