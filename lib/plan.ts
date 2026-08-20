import { prisma } from "./prisma";
export const LIMITS: Record<string, number> = { free: 5, pro: 100 };
export async function getPlan(userId: string) {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { plan: true } });
  return u?.plan ?? "free";
}
export function batchLimit(plan: string) { return LIMITS[plan] ?? 5; }
