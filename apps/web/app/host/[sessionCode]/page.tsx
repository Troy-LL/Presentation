import { Metadata } from "next";
import { headers } from "next/headers";
import { HostConsole } from "@/components/host-console";
import { resolveAppOrigin } from "@/lib/resolve-app-origin";

export async function generateMetadata({
  params
}: {
  params: Promise<{ sessionCode: string }>;
}): Promise<Metadata> {
  const { sessionCode } = await params;
  return {
    title: `Host Dashboard [${sessionCode.toUpperCase()}] — LocalHost`,
    description: "Real-time audience interaction control panel."
  };
}

export default async function HostPage({
  params,
  searchParams
}: {
  params: Promise<{ sessionCode: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const [{ sessionCode }, { token }] = await Promise.all([params, searchParams]);
  const requestHeaders = await headers();
  const appOrigin = resolveAppOrigin(requestHeaders);

  return (
    <HostConsole
      sessionCode={sessionCode.toUpperCase()}
      tokenFromUrl={token}
      appOrigin={appOrigin}
    />
  );
}
