import Optimizer from "@/components/Optimizer";
import { auth } from "@/lib/auth";

export default async function AppPage() {
  const session = await auth();
  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: 32 }}>
      <h1 style={{ fontFamily: "system-ui" }}>PixPress</h1>
      <p>{session?.user ? `Signed in as ${session.user.email}` : "Not signed in — history won't be saved"}</p>
      <Optimizer />
    </main>
  );
}
