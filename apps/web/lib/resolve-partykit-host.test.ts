import { afterEach, describe, expect, it } from "vitest";

import {
  isLoopbackHostname,
  needsSameOriginPartyProxy,
  parsePartyKitHost,
  resolveDirectPartyKitHost,
  resolvePartySocketEndpoint
} from "./resolve-partykit-host";

describe("parsePartyKitHost", () => {
  it("parses host:port values", () => {
    expect(parsePartyKitHost("192.168.1.10:1999")).toEqual({
      hostname: "192.168.1.10",
      port: "1999"
    });
  });
});

describe("isLoopbackHostname", () => {
  it("detects loopback hosts", () => {
    expect(isLoopbackHostname("127.0.0.1")).toBe(true);
    expect(isLoopbackHostname("192.168.1.1")).toBe(false);
  });
});

describe("resolvePartySocketEndpoint", () => {
  const previousHost = process.env.NEXT_PUBLIC_PARTYKIT_HOST;

  afterEach(() => {
    if (previousHost === undefined) {
      delete process.env.NEXT_PUBLIC_PARTYKIT_HOST;
    } else {
      process.env.NEXT_PUBLIC_PARTYKIT_HOST = previousHost;
    }
  });

  it("keeps cloud PartyKit hosts unchanged", () => {
    process.env.NEXT_PUBLIC_PARTYKIT_HOST = "interactive-presentation.troyll.partykit.dev";
    expect(
      resolvePartySocketEndpoint({
        hostname: "hostingwiththelocals.vercel.app",
        host: "hostingwiththelocals.vercel.app",
        protocol: "https:"
      })
    ).toEqual({
      host: "interactive-presentation.troyll.partykit.dev",
      viaProxy: false
    });
  });

  it("uses direct LAN host:port when the page hostname matches", () => {
    process.env.NEXT_PUBLIC_PARTYKIT_HOST = "192.168.0.40:1999";
    expect(
      resolvePartySocketEndpoint({
        hostname: "192.168.0.40",
        host: "192.168.0.40:3000",
        protocol: "http:"
      })
    ).toEqual({
      host: "192.168.0.40:1999",
      viaProxy: false
    });
  });

  it("aligns loopback PartyKit with the page hostname on LAN http", () => {
    process.env.NEXT_PUBLIC_PARTYKIT_HOST = "127.0.0.1:1999";
    expect(
      resolvePartySocketEndpoint({
        hostname: "192.168.0.42",
        host: "192.168.0.42:3000",
        protocol: "http:"
      })
    ).toEqual({
      host: "192.168.0.42:1999",
      viaProxy: false
    });
  });

  it("routes tunnel https traffic through the page origin instead of :1999", () => {
    process.env.NEXT_PUBLIC_PARTYKIT_HOST = "127.0.0.1:1999";
    expect(
      resolvePartySocketEndpoint({
        hostname: "abc.trycloudflare.com",
        host: "abc.trycloudflare.com",
        protocol: "https:"
      })
    ).toEqual({
      host: "abc.trycloudflare.com",
      protocol: "wss",
      viaProxy: true
    });
  });
});

describe("needsSameOriginPartyProxy", () => {
  it("does not proxy PartyKit cloud hosts", () => {
    expect(
      needsSameOriginPartyProxy(
        {
          hostname: "hostingwiththelocals.vercel.app",
          host: "hostingwiththelocals.vercel.app",
          protocol: "https:"
        },
        "interactive-presentation.troyll.partykit.dev"
      )
    ).toBe(false);
  });
});

describe("resolveDirectPartyKitHost", () => {
  it("uses the page hostname when PartyKit is configured on loopback", () => {
    expect(resolveDirectPartyKitHost("192.168.0.42", "127.0.0.1", "1999")).toBe("192.168.0.42:1999");
  });
});