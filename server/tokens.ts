import { createHash, createHmac, randomBytes } from "node:crypto";

export const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export const validToken = (token: string) => /^[A-Za-z0-9_-]{43}$/.test(token);
export const sessionToken = () => randomBytes(32).toString("base64url");
export const sessionCookie = "__Host-uklad-session";
export const loginNoticeCookie = "__Host-uklad-login-email";
export const sessionSeconds = 30 * 24 * 60 * 60;

export function emailToken(kind: "invite" | "login", messageId: string) {
  // The queued message can reconstruct the link without storing its bearer credential.
  const key = process.env.UKLAD_EMAIL_TOKEN_KEY;
  if (!key || !/^[a-fA-F0-9]{64}$/.test(key)) {
    throw new Error(
      "UKLAD_EMAIL_TOKEN_KEY must contain 32 random bytes in hex",
    );
  }
  return createHmac("sha256", Buffer.from(key, "hex"))
    .update(kind + ":" + messageId)
    .digest("base64url");
}
