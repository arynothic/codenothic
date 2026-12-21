import { jwtVerify, SignJWT } from "jose";
import { z } from "zod";

function key() {
  const secret = process.env.REALTIME_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error("REALTIME_SECRET must be at least 32 bytes");
  return new TextEncoder().encode(secret);
}

export async function issueTicket(userId: string) {
  return new SignJWT({}).setProtectedHeader({ alg: "HS256" })
    .setIssuer("codenothic-web").setAudience("codenothic-gateway")
    .setSubject(userId).setIssuedAt().setExpirationTime("45s").sign(key());
}

export async function verifyTicket(ticket: string) {
  if (ticket.length > 2048) throw new Error("Invalid gateway ticket");
  const { payload } = await jwtVerify(ticket, key(), {
    issuer: "codenothic-web", audience: "codenothic-gateway", algorithms: ["HS256"],
    requiredClaims: ["exp", "iat", "sub"], maxTokenAge: "45s",
  });
  return z.uuid().parse(payload.sub);
}
