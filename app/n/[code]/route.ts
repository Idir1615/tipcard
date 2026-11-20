import type { NextRequest } from "next/server";
import { handleScan } from "@/lib/scan";

// Lien écrit dans la puce NFC.
export async function GET(request: NextRequest, ctx: RouteContext<"/n/[code]">) {
  const { code } = await ctx.params;
  return handleScan(request, code, "nfc");
}
