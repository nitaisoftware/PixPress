import { NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(req: Request) {
  const sig = req.headers.get("stripe-signature")!;
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err) {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }

  const setPlanByCustomer = async (customerId: string, plan: string) => {
    const user = await prisma.user.findFirst({ where: { stripeCustomerId: customerId } });
    if (user) await prisma.user.update({ where: { id: user.id }, data: { plan } });
  };

  switch (event.type) {
    case "checkout.session.completed":
    case "customer.subscription.created":
    case "customer.subscription.updated": {
      const obj: any = event.data.object;
      const customerId = obj.customer as string;
      const active = obj.status ? ["active", "trialing"].includes(obj.status) : true;
      await setPlanByCustomer(customerId, active ? "pro" : "free");
      break;
    }
    case "customer.subscription.deleted": {
      const obj: any = event.data.object;
      await setPlanByCustomer(obj.customer as string, "free");
      break;
    }
  }
  return NextResponse.json({ received: true });
}
