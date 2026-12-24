// Local screen-recording helper for the AgentPass demo.
// This is a development tool, not part of the published site.
// Usage:
//   PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs \
//   CHROME_PATH=/path/to/chrome \
//   DEMO_PROVIDER_URL=http://127.0.0.1:8099/v1 \
//   DEMO_MODEL=mock-model DEMO_KEY=test-key \
//   node dev/record_demo.mjs

import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";

const playwrightModule = process.env.PLAYWRIGHT_MODULE || "playwright";
const { chromium } = await import(playwrightModule);
const chromePath = process.env.CHROME_PATH || undefined;
const siteUrl = process.env.DEMO_SITE_URL || "http://127.0.0.1:8080/";
let providerUrl = process.env.DEMO_PROVIDER_URL || "http://127.0.0.1:8099/v1";
let model = process.env.DEMO_MODEL || "mock-model";
let apiKey = process.env.DEMO_KEY_FILE
  ? (await readFile(process.env.DEMO_KEY_FILE, "utf8")).trim()
  : process.env.DEMO_KEY || "test-key";
const configPath = process.env.DEMO_CONFIG || ".demo-provider.json";
try {
  const config = JSON.parse(await readFile(configPath, "utf8"));
  if (config.key) {
    apiKey = String(config.key).trim();
    providerUrl = String(config.providerUrl || providerUrl).trim();
    model = String(config.model || model).trim();
  }
} catch {
  // No local config; use environment variables or the mock defaults.
}
const label = process.env.DEMO_LABEL || "preview";
const pace = Number(process.env.DEMO_PACE || 1);
const outDir = path.resolve("dev/video");
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: chromePath,
  headless: true,
  args: ["--no-sandbox"],
});

// Warm a storage state with the provider key so the recorded page starts connected.
const warmContext = await browser.newContext({viewport: {width: 1440, height: 810}});
const warmPage = await warmContext.newPage();
await warmPage.goto(siteUrl, {waitUntil: "domcontentloaded"});
await warmPage.waitForTimeout(700);
await warmPage.locator("summary", {hasText: "Advanced settings"}).first().click();
await warmPage.fill("#ns-key", apiKey);
await warmPage.fill("#ns-router", providerUrl);
await warmPage.fill("#ns-model", model);
await warmPage.locator("#ns-apply").click();
await warmPage.waitForTimeout(1800);
const storageState = await warmContext.storageState();
await warmContext.close();

const context = await browser.newContext({
  viewport: {width: 1440, height: 810},
  storageState,
  recordVideo: {
    dir: outDir,
    size: {width: 1440, height: 810},
  },
});
const page = await context.newPage();
await page.goto(siteUrl, {waitUntil: "domcontentloaded"});
const wait = (milliseconds) => page.waitForTimeout(milliseconds * pace);
await wait(1200);

const answerCount = () => page.evaluate(() => [...document.querySelectorAll("#ns-msgs .ns-msg.bot")]
  .filter((element) => !element.classList.contains("ns-turn-status")
    && !element.classList.contains("ns-consent")
    && !element.classList.contains("ns-linker")
    && element.innerText.trim().length > 0)
  .length);

const waitForNextAnswer = async (before, timeout = 90000) => {
  await page.waitForFunction((count) => [...document.querySelectorAll("#ns-msgs .ns-msg.bot")]
    .filter((element) => !element.classList.contains("ns-turn-status")
      && !element.classList.contains("ns-consent")
      && !element.classList.contains("ns-linker")
      && element.innerText.trim().length > 0)
    .length > count, before, {timeout});
  await wait(2200);
};

// Hero.
await page.evaluate(() => window.scrollTo({top: 0, behavior: "auto"}));
await wait(3000);

// Shelf.
await page.locator('nav a[href="#shelf"]').click();
await wait(3800);

// Trust card.
await page.locator('nav a[href="#trust"]').click();
await wait(4800);

// Assistant.
await page.locator('nav a[href="#assistant"]').click();
await wait(2000);
const beforeShelfQuestion = await answerCount();
await page.fill("#ns-input", "What is on the shelf?");
await page.locator("#ns-input").press("Enter");
await waitForNextAnswer(beforeShelfQuestion);

// Trust card again, while the voice explains the action ledger.
await page.locator('nav a[href="#trust"]').click();
await wait(4200);
await page.locator('nav a[href="#assistant"]').click();
await wait(1800);

// Hold.
const beforeHold = await answerCount();
await page.fill("#ns-input", "Hold the cordless drill for me tomorrow. My name is Alex Rivera.");
await page.locator("#ns-input").press("Enter");
await page.waitForSelector("dialog.assistant-review", {timeout: 90000});
await wait(2600);
await page.screenshot({path: `docs/agentpass-hold-${label}.png`});
await page.getByRole("button", {name: "Place the hold"}).click();
await page.waitForFunction(() => document.querySelector("#holds-count")?.textContent.includes("1 active"), null, {timeout: 60000});
await waitForNextAnswer(beforeHold).catch(() => {});
await wait(2600);

// Show the hold and the audit trail.
await page.evaluate(() => window.scrollTo({top: 0, behavior: "auto"}));
await page.locator('nav a[href="#shelf"]').click();
await wait(3600);
await page.evaluate(() => document.querySelector("#audit")?.scrollIntoView({behavior: "smooth"}));
await wait(3600);

const video = page.video();
await context.close();
const videoPath = path.join(outDir, `agentpass-demo-${label}.webm`);
await video.saveAs(videoPath);
console.log(`Recorded: ${videoPath}`);
await browser.close();
