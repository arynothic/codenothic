import { afterEach, describe, expect, it, vi } from "vitest";
import { issueTicket, verifyTicket } from "@/lib/realtime-ticket";
import { verifySession } from "@/lib/session";

afterEach(() => vi.unstubAllEnvs());

describe("identity and gateway permission checks", () => {
  it("rejects a Clerk session when issuer configuration is missing", async () => {
    vi.stubEnv("CLERK_ISSUER", undefined);
    expect(await verifySession("unverified")).toBeNull();
  });

  it("derives the private room subject from a valid gateway ticket", async () => {
    vi.stubEnv("REALTIME_SECRET", "test-only-realtime-secret-with-enough-entropy");
    const userId = "058e6480-5e8a-4e23-b891-df6ab7a3390e";
    expect(await verifyTicket(await issueTicket(userId))).toBe(userId);
  });

  it("rejects a ticket signed by a different service", async () => {
    vi.stubEnv("REALTIME_SECRET", "test-only-realtime-secret-with-enough-entropy");
    const ticket = await issueTicket("058e6480-5e8a-4e23-b891-df6ab7a3390e");
    vi.stubEnv("REALTIME_SECRET", "separate-test-key-with-more-than-32-bytes");
    await expect(verifyTicket(ticket)).rejects.toThrow();
  });
});
