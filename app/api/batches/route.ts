import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  const uid = (session?.user as any)?.id;
  if (!uid) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const batches = await prisma.batch.findMany({ where: { userId: uid }, orderBy: { createdAt: "desc" }, take: 500 });
  return NextResponse.json(batches.map(b => ({ ...b, bytesIn: Number(b.bytesIn), bytesOut: Number(b.bytesOut) })));
}

export async function POST(req: Request) {
  const session = await auth();
  const uid = (session?.user as any)?.id;
  if (!uid) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = await req.json();
  const batch = await prisma.batch.create({
    data: { userId: uid, count: b.count, presetId: b.preset, format: b.format ?? "jpeg",
      bytesIn: BigInt(b.bytesIn ?? 0), bytesOut: BigInt(b.bytesOut ?? 0) },
  });
  return NextResponse.json({ id: batch.id });
}
