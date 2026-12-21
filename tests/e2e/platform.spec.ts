import { test, expect } from "@playwright/test";

test("browse the catalog, filter, and open the practice workspace", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Think. Code. Compete." })).toBeVisible();
  await page.getByRole("link", { name: "Explore Problems" }).click();
  await page.getByRole("textbox", { name: "Search problems" }).fill("two sum");
  await page.getByRole("button", { name: "Apply" }).click();
  await page.getByRole("link", { name: "Two Sum", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Two Sum/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in to run code" })).toBeVisible();
  await expect(page.locator(".monaco-editor")).toBeVisible({ timeout: 15_000 });
});

test("sign in, run and submit real code, register, and view leaderboard", async ({ page }) => {
  test.skip(!process.env.TEST_CLERK_EMAIL || !process.env.TEST_CLERK_PASSWORD, "Provide a configured Clerk test identity");
  await page.goto("/sign-in");
  await page.locator('input[name="identifier"]').fill(process.env.TEST_CLERK_EMAIL!);
  await page.getByRole("button", { name: /^Continue$/ }).click();
  await page.locator('input[name="password"]').fill(process.env.TEST_CLERK_PASSWORD!);
  await page.getByRole("button", { name: /^Continue$/ }).click();
  await expect(page).toHaveURL(/dashboard/);
  await page.goto("/problems/two-sum");
  const editor = page.locator(".editor-body textarea").first();
  const source = "import sys\nn, t, *a = map(int,sys.stdin.read().split())\ns = {}\nfor i,x in enumerate(a):\n    if t-x in s:\n        print(s[t-x],i)\n        break\n    s[x]=i";
  await editor.waitFor();
  await editor.focus();
  await page.keyboard.press(process.platform === "darwin" ? "Meta+a" : "Control+a");
  await page.keyboard.insertText(source);
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByText("accepted", { exact: true }).first()).toBeVisible({ timeout: 60_000 });
  const submission = page.waitForResponse((response) => response.url().endsWith("/api/v1/submissions") && response.request().method() === "POST");
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  const response = await submission;
  expect(response.status()).toBe(202);
  const { data } = await response.json();
  await expect(page.locator(`[data-submission-id="${data.id}"]`).getByText("accepted", { exact: true }).first()).toBeVisible({ timeout: 60_000 });
  await page.goto(`/contests/${process.env.TEST_CONTEST_SLUG ?? "warmup-round"}`);
  const register = page.getByRole("button", { name: "Register", exact: true });
  if (await register.isVisible()) await register.click();
  await expect(page.getByText("Registered", { exact: true })).toBeVisible();
  await page.goto("/leaderboard");
  await expect(page.getByRole("heading", { name: "Leaderboard", exact: true })).toBeVisible();
});

test("creates a Clerk test user and completes onboarding", async ({ page }) => {
  test.skip(!process.env.TEST_SIGNUP_EMAIL || !process.env.TEST_SIGNUP_PASSWORD, "Provide a fresh Clerk test email and password");
  await page.goto("/sign-up");
  await page.locator('input[name="emailAddress"]').fill(process.env.TEST_SIGNUP_EMAIL!);
  await page.locator('input[name="password"]').fill(process.env.TEST_SIGNUP_PASSWORD!);
  await page.getByRole("button", { name: /^Continue$/ }).click();
  const verify = page.locator('input[autocomplete="one-time-code"]').first();
  if (await verify.isVisible({ timeout: 3000 }).catch(() => false)) {
    await verify.fill(process.env.TEST_SIGNUP_CODE ?? "424242");
    await page.getByRole("button", { name: /^Continue$/ }).click();
  }
  await expect(page).toHaveURL(/onboarding/);
  await page.getByRole("textbox", { name: "Username" }).fill(`e2e_${Date.now()}`);
  await page.getByRole("textbox", { name: "Display name" }).fill("E2E Member");
  await page.getByRole("button", { name: "Finish setup" }).click();
  await expect(page).toHaveURL(/dashboard/);
});
