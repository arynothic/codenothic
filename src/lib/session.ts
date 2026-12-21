import { createRemoteJWKSet, jwtVerify } from "jose";

let issuerUrl: string | undefined;
let jwks: ReturnType<typeof createRemoteJWKSet> | undefined;

export async function verifySession(token: string) {
  const issuer = process.env.CLERK_ISSUER;
  const origin = process.env.APP_ORIGIN;
  if (!issuer || !origin || token.length > 8192) return null;
  if (issuerUrl !== issuer || !jwks) {
    const endpoint = new URL("/.well-known/jwks.json", issuer);
    if (endpoint.protocol !== "https:") throw new Error("CLERK_ISSUER must use HTTPS");
    issuerUrl = issuer;
    jwks = createRemoteJWKSet(endpoint, { timeoutDuration: 3000 });
  }
  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer, algorithms: ["RS256"], requiredClaims: ["exp", "iat", "sub", "sid", "azp"],
      clockTolerance: 5,
    });
    if (payload.azp !== origin || !payload.sub?.startsWith("user_") ||
        typeof payload.sid !== "string" || payload.sts === "pending") return null;
    return payload.sub;
  } catch {
    return null;
  }
}
