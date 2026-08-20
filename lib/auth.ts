import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  providers: [
    Google({ clientId: process.env.AUTH_GOOGLE_ID, clientSecret: process.env.AUTH_GOOGLE_SECRET }),
    Credentials({
      credentials: { email: {}, password: {}, name: {} },
      async authorize(c) {
        const email = String(c?.email || "").toLowerCase();
        const password = String(c?.password || "");
        if (!email || !password) return null;
        let user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
          // sign-up on first credential login
          user = await prisma.user.create({
            data: { email, name: String(c?.name || email.split("@")[0]), passwordHash: await bcrypt.hash(password, 10) },
          });
        } else if (user.passwordHash && !(await bcrypt.compare(password, user.passwordHash))) {
          return null;
        }
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) { if (user) token.uid = (user as any).id; return token; },
    async session({ session, token }) { if (token.uid) (session.user as any).id = token.uid; return session; },
  },
});
