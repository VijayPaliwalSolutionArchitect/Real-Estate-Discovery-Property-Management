import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT_DIR = path.resolve(process.cwd(), "..", "..");
const DESKTOP_DIR = path.join(ROOT_DIR, "screens", "desktop");
const MOBILE_DIR = path.join(ROOT_DIR, "screens", "mobile");

fs.mkdirSync(DESKTOP_DIR, { recursive: true });
fs.mkdirSync(MOBILE_DIR, { recursive: true });

const ROUTES = [
  { name: "01_home_bento_catalog", path: "/" },
  { name: "02_search_split_geo", path: "/search" },
  { name: "03_pdp_verified_listing", path: "/listings/lst-1001" },
  { name: "04_compare_matrix", path: "/compare" },
  { name: "05_projects_rera", path: "/projects" },
  { name: "06_deals_emi_screening", path: "/deals" },
  { name: "07_pms_rent_ledger", path: "/pms" },
  { name: "08_owner_payouts", path: "/owner" },
  { name: "09_admin_command_center", path: "/admin" },
  { name: "10_login_jwt_google_sso", path: "/login" },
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

async function main() {
  const server = spawn(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "start", "--", "-p", "3010"], {
    cwd: process.cwd(),
    stdio: "ignore",
    shell: true,
  });

  try {
    await waitForServer("http://127.0.0.1:3010");
    const browser = await chromium.launch();

    // 10 Desktop Screens (1440x900)
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const desktopPage = await desktopCtx.newPage();
    for (const route of ROUTES) {
      await desktopPage.goto(`http://127.0.0.1:3010${route.path}`, { waitUntil: "networkidle" });
      await desktopPage.waitForTimeout(350);
      await desktopPage.screenshot({
        path: path.join(DESKTOP_DIR, `${route.name}.png`),
        fullPage: false,
      });
    }
    await desktopCtx.close();

    // 10 Mobile Screens (390x844)
    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobilePage = await mobileCtx.newPage();
    for (const route of ROUTES) {
      await mobilePage.goto(`http://127.0.0.1:3010${route.path}`, { waitUntil: "networkidle" });
      await mobilePage.waitForTimeout(350);
      await mobilePage.screenshot({
        path: path.join(MOBILE_DIR, `${route.name}.png`),
        fullPage: false,
      });
    }
    await mobileCtx.close();

    await browser.close();
    console.log("Captured 10 desktop and 10 mobile screens in /screens/");
  } finally {
    server.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
