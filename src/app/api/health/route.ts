import { NextResponse } from "next/server";
import { getEnvStatus } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const envStatus = getEnvStatus();

  return NextResponse.json(
    {
      status: "ok",
      version: "1.0.0",
      stage: "v1-tahap-1-foundation",
      timestamp: new Date().toISOString(),
      environment: {
        appName: envStatus.appName,
        tagline: envStatus.tagline,
        timezone: envStatus.timezone,
        supabaseClientConfigured: envStatus.supabaseClientConfigured,
        supabaseAdminConfigured: envStatus.supabaseAdminConfigured,
        aiProviderConfigured: envStatus.aiProviderConfigured,
        ga4Configured: envStatus.ga4Configured,
      },
    },
    { status: 200 },
  );
}
