import { describe, expect, it } from "vitest";

import { buildJoinUrl, resolveAppOrigin } from "./resolve-app-origin";

function headersFrom(record: Record<string, string>): Headers {
  return new Headers(record);
}

describe("resolveAppOrigin", () => {
  it("prefers the Origin header when present", () => {
    const origin = resolveAppOrigin(
      headersFrom({
        origin: "https://hostingwiththelocals.vercel.app",
        host: "localhost:3000"
      })
    );
    expect(origin).toBe("https://hostingwiththelocals.vercel.app");
  });

  it("builds origin from x-forwarded headers when Origin is missing", () => {
    const origin = resolveAppOrigin(
      headersFrom({
        "x-forwarded-host": "abc123.trycloudflare.com",
        "x-forwarded-proto": "https",
        host: "localhost:3000"
      })
    );
    expect(origin).toBe("https://abc123.trycloudflare.com");
  });

  it("uses the Host header when forwarded headers are absent", () => {
    const origin = resolveAppOrigin(
      headersFrom({
        host: "192.168.0.42:3000"
      })
    );
    expect(origin).toBe("http://192.168.0.42:3000");
  });

  it("falls back to NEXT_PUBLIC_APP_URL when no request host is available", () => {
    const previous = process.env.NEXT_PUBLIC_APP_URL;
    process.env.NEXT_PUBLIC_APP_URL = "http://10.0.0.5:3000";
    try {
      const origin = resolveAppOrigin(new Headers());
      expect(origin).toBe("http://10.0.0.5:3000");
    } finally {
      if (previous === undefined) {
        delete process.env.NEXT_PUBLIC_APP_URL;
      } else {
        process.env.NEXT_PUBLIC_APP_URL = previous;
      }
    }
  });
});

describe("buildJoinUrl", () => {
  it("returns an absolute join URL for the session code", () => {
    expect(buildJoinUrl("https://abc.trycloudflare.com", "xk29a")).toBe(
      "https://abc.trycloudflare.com/join?code=XK29A"
    );
  });
});