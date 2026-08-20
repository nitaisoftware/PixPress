import { NextResponse } from "next/server";
import Stripe from "stripe";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST() {
  const session = await auth();
  const uid = (session?.user as any)?.id;
  if (!uid) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { id: uid } });
  if (!user) return NextResponse.json({ error: "no user" }, { status: 404 });

  let customerId = user.stripeCustomerId;
  if (!customerId) {
    const c = await stripe.customers.create({ email: user.email });
    customerId = c.id;
    await prisma.user.update({ where: { id: uid }, data: { stripeCustomerId: customerId } });
  }
  const checkout = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    line_items: [{ price: process.env.STRIPE_PRICE_PRO!, quantity: 1 }],
    success_url: process.env.NEXT_PUBLIC_BASE_URL + "/app?upgraded=1",
    cancel_url: process.env.NEXT_PUBLIC_BASE_URL + "/pricing",
  });
  return NextResponse.json({ url: checkout.url });
}
