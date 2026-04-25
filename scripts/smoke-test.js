const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

async function run() {
  const screenshotDir = path.join(process.cwd(), "screenshots");
  fs.mkdirSync(screenshotDir, { recursive: true });
  const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
  const launchOptions = fs.existsSync(edgePath)
    ? { headless: true, executablePath: edgePath }
    : { headless: true };

  const browser = await chromium.launch(launchOptions);
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];

  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });

  await page.goto("http://127.0.0.1:5173", { waitUntil: "networkidle" });
  const cards = await page.locator(".activity-card").count();
  await page.screenshot({ path: path.join(screenshotDir, "first-draft.png"), fullPage: true });

  await page.click('[data-id="beach-volley"] [data-action="join"]');
  await page.waitForSelector("#chatDialog[open]");
  const chatTitle = await page.locator("#chatTitle").textContent();

  await browser.close();

  if (errors.length > 0) {
    throw new Error(errors.join("\n"));
  }

  console.log(JSON.stringify({ cards, chatTitle }));
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
