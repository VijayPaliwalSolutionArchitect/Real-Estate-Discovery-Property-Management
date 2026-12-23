import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT_DIR = path.resolve(process.cwd(), "..", "..");
const DESKTOP_DIR = path.join(ROOT_DIR, "screens", "desktop");
const MOBILE_DIR = path.join(ROOT_DIR, "screens", "mobile");

fs.mkdirSync(DESKTOP_DIR, { recursive: true });
fs.mkdirSync(MOBILE_DIR, { recursive: true });

// 50-50 Light & Dark capture across 10 Desktop and 10 Mobile screens
const ROUTES = [
  { name: "01_home_bento_catalog_light", path: "/", theme: "light" },
  { name: "02_search_split_geo_light", path: "/search", theme: "light" },
  { name: "03_pdp_verified_listing_light", path: "/listings/lst-1001", theme: "light" },
  { name: "04_compare_matrix_light", path: "/compare", theme: "light" },
  { name: "05_projects_rera_light", path: "/projects", theme: "light" },
  { name: "06_deals_emi_screening_dark", path: "/deals", theme: "dark" },
  { name: "07_pms_rent_ledger_dark", path: "/pms", theme: "dark" },
  { name: "08_owner_payouts_dark", path: "/owner", theme: "dark" },
  { name: "09_admin_command_center_dark", path: "/admin", theme: "dark" },
  { name: "10_login_jwt_google_sso_dark", path: "/login", theme: "dark" },
];

async function waitForServer(url, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Server did not respond within ${timeoutMs}ms`);
}

async function captureSet(page, outDir) {
  // Remove previous PNGs so old filenames don't linger
  for (const file of fs.readdirSync(outDir)) {
    if (file.endsWith(".png")) fs.unlinkSync(path.join(outDir, file));
  }

  for (const route of ROUTES) {
    await page.goto(`http://127.0.0.1:3010${route.path}`, { waitUntil: "networkidle" });
    const radioLabel = route.theme === "dark" ? "Dark theme" : "Light theme";
    await page.getByRole("radio", { name: radioLabel }).click();
    await page.waitForTimeout(300);
    await page.screenshot({
      path: path.join(outDir, `${route.name}.png`),
      fullPage: false,
    });
  }
}

async function main() {
  const server = spawn(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "start", "--", "-p", "3010"], {
    cwd: process.cwd(),
    stdio: "ignore",
    shell: true,
  });

  try {
    await waitForServer("http://127.0.0.1:3010");
    const browser = await chromium.launch();

    // 10 Desktop Screens (1440x900) — 5 Light + 5 Dark
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const desktopPage = await desktopCtx.newPage();
    await captureSet(desktopPage, DESKTOP_DIR);
    await desktopCtx.close();

    // 10 Mobile Screens (390x844) — 5 Light + 5 Dark
    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobilePage = await mobileCtx.newPage();
    await captureSet(mobilePage, MOBILE_DIR);
    await mobileCtx.close();

    await browser.close();
    console.log("Captured 50-50 Light/Dark (10 desktop + 10 mobile) screens in /screens/");
  } finally {
    server.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
