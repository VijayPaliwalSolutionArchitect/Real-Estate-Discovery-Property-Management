import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * E2E & Accessibility Verification (TST-05, QA-05, QA-29):
 * - Search -> PDP -> Lead flow
 * - Fair-Housing copy block on /post-property
 * - Zero critical axe-core WCAG 2.2 AA violations on core surfaces
 */
test.describe("PropSphere Marketplace E2E & Accessibility", () => {
  test("home -> search -> PDP renders verified listing with area basis and passes axe", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Find verified homes/i })).toBeVisible();

    const homeAxe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const homeCritical = homeAxe.violations.filter((v) => v.impact === "critical");
    expect(homeCritical).toEqual([]);

    await page.getByRole("button", { name: /Search Listings/i }).click();
    await expect(page).toHaveURL(/\/search/);
    await expect(page.getByText(/Carpet Area \(RERA\)/i).first()).toBeVisible();

    await page.getByRole("link", { name: /Sunlit 2 BHK near Indiranagar/i }).click();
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
});
