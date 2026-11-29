import { afterEach, describe, expect, it } from "vitest";

import {
  isLoopbackHostname,
  parsePartyKitHost,
  resolvePartyKitHost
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

describe("resolvePartyKitHost", () => {
  const previousHost = process.env.NEXT_PUBLIC_PARTYKIT_HOST;
  const previousMode = process.env.NEXT_PUBLIC_MODE;

  afterEach(() => {
    if (previousHost === undefined) {
      delete process.env.NEXT_PUBLIC_PARTYKIT_HOST;
    } else {
      process.env.NEXT_PUBLIC_PARTYKIT_HOST = previousHost;
    }
    if (previousMode === undefined) {
      delete process.env.NEXT_PUBLIC_MODE;
    } else {
      process.env.NEXT_PUBLIC_MODE = previousMode;
    }
  });

  it("keeps cloud PartyKit hosts unchanged", () => {
    process.env.NEXT_PUBLIC_PARTYKIT_HOST = "interactive-presentation.troyll.partykit.dev";
    expect(resolvePartyKitHost("hostingwiththelocals.vercel.app")).toBe(
      "interactive-presentation.troyll.partykit.dev"
    );
  });

  it("replaces loopback config with the page hostname", () => {
    process.env.NEXT_PUBLIC_PARTYKIT_HOST = "127.0.0.1:1999";
    expect(resolvePartyKitHost("192.168.0.42")).toBe("192.168.0.42:1999");
  });

  it("replaces loopback config with a tunnel hostname", () => {
    process.env.NEXT_PUBLIC_PARTYKIT_HOST = "127.0.0.1:1999";
    expect(resolvePartyKitHost("abc.trycloudflare.com")).toBe("abc.trycloudflare.com:1999");
  });

  it("aligns LAN config with the browser hostname when they differ", () => {
    process.env.NEXT_PUBLIC_PARTYKIT_HOST = "192.168.0.40:1999";
    expect(resolvePartyKitHost("abc.trycloudflare.com")).toBe("abc.trycloudflare.com:1999");
  });
});