import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/apikey";

export async function GET(req: Request) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const key = await prisma.apiKey.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!key) return NextResponse.json({ error: "invalid api key" }, { status: 401 });
  return NextResponse.json({ calls: key.callCount });
}
