import { randomUUID } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ApiError } from "@/lib/api";
import { database } from "@/lib/db";
import { verifySession } from "@/lib/session";

export const clerkIdentity = z.object({
  id: z.string().regex(/^user_[a-zA-Z0-9_]+$/),
  first_name: z.string().nullish(),
  last_name: z.string().nullish(),
  username: z.string().nullish(),
  image_url: z.url().nullish(),
  updated_at: z.number().int().optional(),
});

export async function syncIdentity(identity: z.infer<typeof clerkIdentity>, when?: Date) {
  const name = [identity.first_name, identity.last_name].filter(Boolean).join(" ") || identity.username || "Member";
  const data = { displayName: name.slice(0, 80), avatarUrl: identity.image_url ?? null };
  const seen = identity.updated_at === undefined ? when ?? new Date(0) : new Date(identity.updated_at);
  return database().$transaction(async (tx) => {
    const id = randomUUID();
    const created = await tx.user.createMany({
      data: { id, clerkId: identity.id, identityAt: seen },
      skipDuplicates: true,
    });
    if (created.count) {
      await tx.userProfile.create({ data: { userId: id, ...data, username: `member_${id.replaceAll("-", "").slice(0, 16)}` } });
      await tx.userStatistics.create({ data: { userId: id } });
    } else {
      const changed = await tx.user.updateMany({
        where: { clerkId: identity.id, disabledAt: null, OR: [{ identityAt: null }, { identityAt: { lt: seen } }] },
        data: { identityAt: seen },
      });
      if (changed.count) {
        await tx.userProfile.updateMany({ where: { user: { clerkId: identity.id } }, data: { avatarUrl: data.avatarUrl } });
        await tx.userProfile.updateMany({
          where: { user: { clerkId: identity.id }, onboardedAt: null },
          data: { displayName: data.displayName },
        });
      }
    }
    return tx.user.findUnique({ where: { clerkId: identity.id }, include: { profile: true, statistics: true } });
  });
}

export const currentUser = cache(async () => {
  const authorization = (await headers()).get("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : (await cookies()).get("__session")?.value;
  if (!token) return null;
  const clerkId = await verifySession(token);
  if (!clerkId) return null;
  const existing = await database().user.findUnique({ where: { clerkId }, include: { profile: true, statistics: true } });
  if (existing) return existing.disabledAt ? null : existing;
  const secret = process.env.CLERK_SECRET_KEY;
  if (!secret) throw new Error("CLERK_SECRET_KEY is required for provisioning");
  const response = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(clerkId)}`, {
    headers: { Authorization: `Bearer ${secret}` },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Clerk user lookup failed");
  const identity = clerkIdentity.parse(await response.json());
  if (identity.id !== clerkId) throw new Error("Clerk identity mismatch");
  const user = await syncIdentity(identity);
  return user?.disabledAt ? null : user;
});

export async function apiUser() {
  const user = await currentUser();
  if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
  return user;
}

export async function apiAdmin() {
  const user = await apiUser();
  if (user.role !== "ADMIN") throw new ApiError(403, "FORBIDDEN", "Administrator access is required.");
  return user;
}

export async function pageUser(options: { admin?: boolean; onboarding?: boolean } = {}) {
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  if (options.admin && user.role !== "ADMIN") redirect("/dashboard");
  if (!options.onboarding && !user.profile?.onboardedAt) redirect("/onboarding");
  return user;
}
