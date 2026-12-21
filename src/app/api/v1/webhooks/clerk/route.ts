import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { ApiError, ok, readBody, route } from "@/lib/api";
import { clerkIdentity, syncIdentity } from "@/lib/auth";
import { database } from "@/lib/db";

const envelope = z.object({ type: z.string(), data: z.unknown() });

export const POST = route(async (request) => {
  const secret = process.env.CLERK_WEBHOOK_SIGNING_SECRET;
  if (!secret?.startsWith("whsec_")) throw new Error("Configure the Clerk webhook signing secret");
  const raw = await readBody(request, 256 * 1024);
  const id = request.headers.get("svix-id");
  const time = request.headers.get("svix-timestamp");
  const signed = request.headers.get("svix-signature") ?? "";
  const seconds = Number(time);
  if (!id || !time || !Number.isSafeInteger(seconds) || Math.abs(Date.now() / 1000 - seconds) > 300) {
    throw new ApiError(401, "INVALID_SIGNATURE", "Invalid webhook signature.");
  }
  const digest = createHmac("sha256", Buffer.from(secret.slice(6), "base64")).update(`${id}.${time}.${raw}`).digest();
  const verified = signed.split(" ").some((entry) => {
    if (!entry.startsWith("v1,")) return false;
    const candidate = Buffer.from(entry.slice(3), "base64");
    return candidate.length === digest.length && timingSafeEqual(candidate, digest);
  });
  if (!verified) throw new ApiError(401, "INVALID_SIGNATURE", "Invalid webhook signature.");
  let value: unknown;
  try { value = JSON.parse(raw); } catch { throw new ApiError(400, "INVALID_JSON", "Invalid webhook payload."); }
  const event = envelope.parse(value);
  if (event.type === "user.created" || event.type === "user.updated") {
    await syncIdentity(clerkIdentity.parse(event.data), new Date(seconds * 1000));
  } else if (event.type === "user.deleted") {
    const { id: clerkId } = clerkIdentity.pick({ id: true }).parse(event.data);
    const disabledAt = new Date(seconds * 1000);
    await database().user.upsert({
      where: { clerkId },
      create: { clerkId, disabledAt, identityAt: disabledAt },
      update: { disabledAt },
    });
  }
  return ok({ received: true });
});
