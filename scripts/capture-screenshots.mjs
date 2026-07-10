/**
 * Capture portfolio README screenshots from the live demo.
 *
 * Requires: npm install -D playwright && npx playwright install chromium
 *
 * Usage: node scripts/capture-screenshots.mjs
 */
import { chromium } from "playwright";
import { mkdir } from "fs/promises";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const BASE =
  process.env.SCREENSHOT_BASE ?? "https://stripe-subscription-web.onrender.com";

async function hydrate(page) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await page.goto(BASE, { waitUntil: "load", timeout: 180000 });
    await page.waitForTimeout(20000);
    const count = await page.locator("input").count();
    if (count > 0) return;
    console.warn(`Hydrate attempt ${attempt}: form not ready (${count} inputs), retrying…`);
  }
  throw new Error("Page did not render form inputs after retries");
}

async function createCheckout(page, locale) {
  await hydrate(page);

  if (locale === "ja") {
    await page.getByRole("button", { name: "JP" }).click();
    await page.waitForTimeout(600);
  }

  const createLabel = locale === "ja" ? "チェックアウトを作成" : "Create checkout";
  const completeLabel = locale === "ja" ? "決済を完了（モック）" : "Complete payment (Mock)";
  const activeLabel = locale === "ja" ? "有効" : "Active";
  const checkoutCreatedLabel = locale === "ja" ? "チェックアウト作成済み" : "Checkout created";

  await page.locator('input[type="email"]').fill(`demo.${Date.now()}@example.invalid`);
  await page.getByRole("button", { name: createLabel }).click();
  await page.getByText(checkoutCreatedLabel).first().waitFor({ timeout: 120000 });
  await page.waitForTimeout(800);

  return { createLabel, completeLabel, activeLabel };
}

await mkdir(join(ROOT, "docs/screenshots"), { recursive: true });

const browser = await chromium.launch();

const checkoutPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await createCheckout(checkoutPage, "en");
await checkoutPage.screenshot({
  path: join(ROOT, "docs/screenshots/screenshot-en-checkout.png"),
  fullPage: true,
});

const activeEnPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const enLabels = await createCheckout(activeEnPage, "en");
await activeEnPage.getByRole("button", { name: enLabels.completeLabel }).click();
await activeEnPage.getByText(enLabels.activeLabel).first().waitFor({ timeout: 120000 });
await activeEnPage.waitForTimeout(800);
await activeEnPage.screenshot({
  path: join(ROOT, "docs/screenshots/screenshot-en-active.png"),
  fullPage: true,
});

const activeJaPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const jaLabels = await createCheckout(activeJaPage, "ja");
await activeJaPage.getByRole("button", { name: jaLabels.completeLabel }).click();
await activeJaPage.getByText(jaLabels.activeLabel).first().waitFor({ timeout: 120000 });
await activeJaPage.waitForTimeout(800);
await activeJaPage.screenshot({
  path: join(ROOT, "docs/screenshots/screenshot-ja-active.png"),
  fullPage: true,
});

await browser.close();
console.log("Screenshots saved to docs/screenshots/");
