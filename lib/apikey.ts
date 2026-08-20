import crypto from "crypto";
export function generateApiKey(env: "live" | "test") {
  const token = "pk_" + env + "_" + crypto.randomBytes(18).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  return { token, tokenHash, last4: token.slice(-4) };
}
export function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}
