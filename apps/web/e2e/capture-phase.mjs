import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const phase = process.argv[2] || "phase-1";
const ROOT_DIR = path.resolve(process.cwd(), "..", "..");
const OUT_DIR = path.join(ROOT_DIR, "screens", phase);
fs.mkdirSync(OUT_DIR, { recursive: true });

const PHASE_ROUTES = {
  "phase-1": [
    { name: "p1_01_login_jwt_mfa_desktop", path: "/login", width: 1440, height: 900, theme: "light" },
    { name: "p1_02_home_verified_desktop", path: "/", width: 1440, height: 900, theme: "dark" },
  ],
  "phase-2": [
    { name: "p2_01_search_split_map_desktop", path: "/search", width: 1440, height: 900, theme: "light" },
    { name: "p2_02_saved_wishlist_desktop", path: "/saved", width: 1440, height: 900, theme: "light" },
    { name: "p2_03_pdp_price_chart_visit_desktop", path: "/listings/lst-1001", width: 1440, height: 900, theme: "dark" },
    { name: "p2_04_admin_crm_kanban_desktop", path: "/admin", width: 1440, height: 900, theme: "dark" },
  ],
  "phase-3": [
    { name: "p3_01_tenant_portal_desktop", path: "/tenant", width: 1440, height: 900, theme: "light" },
    { name: "p3_02_pms_kanban_desktop", path: "/pms", width: 1440, height: 900, theme: "dark" },
  ],
  "phase-4": [
    { name: "p4_01_copilot_sse_expanded_desktop", path: "/", width: 1440, height: 900, theme: "light", openCopilot: true },
    { name: "p4_02_admin_rag_sync_desktop", path: "/admin", width: 1440, height: 900, theme: "dark" },
  ],
};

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
  throw new Error(`Server timeout on ${url}`);
}

async function main() {
  const targets = PHASE_ROUTES[phase];
  if (!targets) throw new Error(`Unknown phase: ${phase}`);

  const server = spawn(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "start", "--", "-p", "3011"], {
    cwd: process.cwd(),
    stdio: "ignore",
    shell: true,
  });

  try {
    await waitForServer("http://127.0.0.1:3011");
    const browser = await chromium.launch();

    for (const item of targets) {
      const ctx = await browser.newContext({ viewport: { width: item.width, height: item.height } });
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:3011${item.path}`, { waitUntil: "networkidle" });
      const radioLabel = item.theme === "dark" ? "Dark theme" : "Light theme";
      await page.getByRole("radio", { name: radioLabel }).click();
      if (item.openCopilot) {
        await page.getByRole("button", { name: /Open PropSphere AI Copilot/i }).click();
      }
      await page.waitForTimeout(350);
      await page.screenshot({ path: path.join(OUT_DIR, `${item.name}.png`), fullPage: false });
      await ctx.close();
    }

    await browser.close();
    console.log(`Captured ${targets.length} screenshots for ${phase} in screens/${phase}/`);
  } finally {
    server.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
