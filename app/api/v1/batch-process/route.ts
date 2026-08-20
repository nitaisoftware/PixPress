import { NextResponse } from "next/server";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/apikey";
import { batchLimit } from "@/lib/plan";

// Developer-facing REST API: POST images as multipart, get optimized bytes back.
// Auth: Authorization: Bearer <api_key>
export async function POST(req: Request) {
  const authz = req.headers.get("authorization") || "";
  const token = authz.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "missing api key" }, { status: 401 });

  const key = await prisma.apiKey.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!key || key.status !== "active") return NextResponse.json({ error: "invalid api key" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { id: key.userId } });
  const limit = batchLimit(user?.plan ?? "free");

  const form = await req.formData();
  const files = form.getAll("files").filter(Boolean) as File[];
  if (!files.length) return NextResponse.json({ error: "no files" }, { status: 400 });
  if (files.length > limit) return NextResponse.json({ error: "batch exceeds plan limit of " + limit }, { status: 402 });

  const preset = String(form.get("preset") || "shopify");
  const format = String(form.get("format") || "jpeg");
  const quality = Math.max(30, Math.min(100, parseInt(String(form.get("quality") || "82"))));
  const sizes: Record<string, number> = { shopify: 2048, amazon: 1600, instagram: 1080 };
  const max = sizes[preset] || parseInt(String(form.get("maxSize") || "1200"));

  const results: any[] = [];
  for (const f of files) {
    const buf = Buffer.from(await f.arrayBuffer());
    let img = sharp(buf).resize(max, max, { fit: "inside", withoutEnlargement: true });
    if (format === "png") img = img.png({ quality });
    else if (format === "webp") img = img.webp({ quality });
    else img = img.jpeg({ quality });
    const out = await img.toBuffer();
    results.push({ name: f.name, bytesIn: buf.length, bytesOut: out.length });
  }

  await prisma.$transaction([
    prisma.apiKey.update({ where: { id: key.id }, data: { callCount: { increment: 1 } } }),
    prisma.batch.create({ data: { userId: key.userId, count: files.length, presetId: preset, format,
      bytesIn: BigInt(results.reduce((a, r) => a + r.bytesIn, 0)),
      bytesOut: BigInt(results.reduce((a, r) => a + r.bytesOut, 0)) } }),
  ]);

  return NextResponse.json({ results });
}
