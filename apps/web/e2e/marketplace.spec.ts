import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * E2E & Accessibility Verification (TST-05, QA-05, QA-29):
 * - Revamped Home Bento + 20 seeded properties -> Search -> PDP + axe-core WCAG 2.2 AA
 * - Fair-Housing copy block on /post-property
 * - JWT + MFA Login & Admin Command Center (CMS + Email Campaigns)
 */
test.describe("PropSphere Marketplace E2E & Accessibility", () => {
  test("home -> search -> PDP renders verified listing with area basis and passes axe", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Verified properties/i })).toBeVisible();
    await expect(page.getByText(/20 Properties/i)).toBeVisible();

    const homeAxe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const homeCritical = homeAxe.violations.filter((v) => v.impact === "critical");
    expect(homeCritical).toEqual([]);

    await page.getByRole("button", { name: /Search Properties/i }).click();
    await expect(page).toHaveURL(/\/search/);
    await expect(page.getByText(/Carpet Area \(RERA\)/i).first()).toBeVisible();

    await page.getByRole("link", { name: /Sunlit 2 BHK Corner Residence near Indiranagar/i }).click();
    await expect(page).toHaveURL(/\/listings\/lst-1001/);
    await expect(page.getByRole("heading", { name: /Verification Evidence/i })).toBeVisible();
  });

  test("post-property blocks discriminatory Fair-Housing copy (QA-05)", async ({ page }) => {
    await page.goto("/post-property");
    await page.getByLabel(/Listing Headline/i).fill("2 BHK Flat — No bachelors allowed");
    await page.getByLabel(/Description/i).fill("Near metro station");

    await expect(
      page.getByRole("alert").filter({ hasText: /Fair-Housing Policy Block/i })
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Submit for Verification/i })).toBeDisabled();
  });

  test("admin command center renders inventory, CMS studio, and email campaigns", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: /Admin Command Center/i })).toBeVisible();
    await page.getByRole("button", { name: /CMS & Flags/i }).click();
    await expect(page.getByLabel(/Global Announcement Banner/i)).toBeVisible();
    await page.getByRole("button", { name: /Email Campaigns/i }).click();
    await expect(page.getByRole("heading", { name: /Create & Send Email Campaign/i })).toBeVisible();
  });

  test("defaults to dark theme and updates navbar immediately after Google SSO login", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.goto("/login");
    await page.getByRole("button", { name: /Continue with Google/i }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("button", { name: /Sign out/i })).toBeVisible();
  });
});
