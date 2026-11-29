import { NextResponse } from "next/server";

import type { SessionResponse } from "@interactive-presentation/types";

import { initializeSessionRoom } from "@/lib/party-admin";
import { buildJoinUrl, resolveAppOrigin } from "@/lib/resolve-app-origin";
import { generateHostToken } from "@/lib/security";
import { generateSessionCode } from "@/lib/session-code";

export async function POST(request: Request) {
  const origin = resolveAppOrigin(request.headers);

  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const sessionCode = generateSessionCode();
      const hostToken = generateHostToken();

      try {
        await initializeSessionRoom(sessionCode, hostToken);

        const joinUrl = buildJoinUrl(origin, sessionCode);
        const payload: SessionResponse = {
          sessionCode,
          hostToken,
          joinUrl,
          qrValue: joinUrl
        };

        return NextResponse.json(payload, { status: 201 });
      } catch (error) {
        console.error(`Attempt ${attempt} failed with error:`, error);
        if (!(error instanceof Error) || !error.message.includes("already exists")) {
          throw error;
        }
      }
    }

    throw new Error("Could not reserve a unique session code.");
  } catch (error) {
    console.error("Outer catch block caught an error:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Could not create session."
      },
      { status: 500 }
    );
  }

}
