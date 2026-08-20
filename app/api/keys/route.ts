import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateApiKey } from "@/lib/apikey";

export async function GET() {
  const session = await auth();
  const uid = (session?.user as any)?.id;
  if (!uid) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const keys = await prisma.apiKey.findMany({ where: { userId: uid }, orderBy: { createdAt: "desc" } });
  return NextResponse.json(keys.map(k => ({ id: k.id, name: k.name, env: k.env, last4: k.last4, status: k.status, createdAt: k.createdAt })));
}

export async function POST(req: Request) {
  const session = await auth();
  const uid = (session?.user as any)?.id;
  if (!uid) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { name, env } = await req.json();
  const { token, tokenHash, last4 } = generateApiKey(env === "test" ? "test" : "live");
  const key = await prisma.apiKey.create({ data: { userId: uid, name: name || "Untitled", env: env || "live", tokenHash, last4 } });
  // token is returned ONCE — never stored in plaintext
  return NextResponse.json({ id: key.id, name: key.name, token });
}

export async function DELETE(req: Request) {
  const session = await auth();
  const uid = (session?.user as any)?.id;
  if (!uid) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await req.json();
  await prisma.apiKey.updateMany({ where: { id, userId: uid }, data: { status: "revoked", revokedAt: new Date() } });
  return NextResponse.json({ ok: true });
}
