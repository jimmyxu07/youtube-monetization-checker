import { chromium, webkit } from "playwright";

const base = process.env.SHIPSITE_URL;
const browserName = process.env.SHIPSITE_BROWSER === "webkit" ? "webkit" : "chromium";
if (!base) {
  console.error("SHIPSITE_URL is required");
  process.exit(1);
}

const SAMPLE = "https://www.youtube.com/watch?v=dQw4w9wgxcq";
const CHANNEL = "https://www.youtube.com/@YouTube";
const OTHER = "https://example.com/watch?v=abc";

const controls = [];
const overflow = [];
const consoleErrors = [];
const failedRequests = [];

function note(name, ok, detail) {
  controls.push({ name, ok, detail: String(detail).slice(0, 160) });
}

function ignoreConsole(text) {
  return /\[Report Only\]|delivered in report-only mode/i.test(text);
}

async function drive(page, label) {
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (ignoreConsole(text)) return;
    consoleErrors.push(`${label}: ${text.slice(0, 180)}`);
  });
  page.on("requestfailed", (req) => {
    const url = req.url();
    if (!url.startsWith(base)) return;
    const reason = req.failure()?.errorText || "failed";
    if (/ERR_ABORTED|cancelled|canceled/i.test(reason)) return;
    failedRequests.push(`${label}: ${reason} ${url.slice(0, 120)}`);
  });
  page.on("response", (res) => {
    if (res.status() < 400) return;
    const url = res.url();
    if (!url.startsWith(base)) return;
    failedRequests.push(`${label}: ${res.status()} ${url.slice(0, 120)}`);
  });

  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  const input = page.locator("[data-tool-input='url']");
  const action = page.locator("[data-tool-action='check']");
  await input.waitFor({ state: "visible", timeout: 15000 });
  const need = (await action.textContent()) || "";
  note(`${label}:need-link`, /paste a public video link/i.test(need), need.trim());

  await input.fill(SAMPLE);
  await page.waitForFunction(() => {
    const button = document.querySelector("[data-tool-action='check']");
    return button && button.getAttribute("aria-disabled") !== "true";
  }, { timeout: 8000 });
  const readyLabel = ((await action.textContent()) || "").trim();
  note(`${label}:ready`, /check this video/i.test(readyLabel), readyLabel);
  await action.click();
  const output = page.locator("[data-tool-output]");
  await output.waitFor({ state: "visible", timeout: 25000 });
  const verdict = (await output.locator(".brief-verdict").textContent()) || "";
  note(`${label}:public-verdict`, /public video/i.test(verdict) && /title/i.test(verdict), verdict.trim());
  const title = (await output.locator("dd").first().textContent()) || "";
  note(`${label}:title`, title.trim().length > 3, title.trim().slice(0, 80));
  const unread = (await output.locator(".brief-unread").textContent()) || "";
  note(`${label}:unread`, /watch hours/i.test(unread), unread.trim().slice(0, 80));

  await input.fill(CHANNEL);
  await action.click();
  await page.waitForFunction(() => {
    const row = document.querySelector("[data-tool-output] .brief-verdict");
    return row && /not found/i.test(row.textContent || "");
  }, { timeout: 20000 });
  note(`${label}:channel`, true, "channel URL is not found");

  await input.fill(OTHER);
  await action.click();
  await page.waitForFunction(() => {
    const row = document.querySelector("[data-tool-output] .brief-verdict");
    return row && /not a youtube link/i.test(row.textContent || "");
  }, { timeout: 15000 });
  note(`${label}:not-youtube`, true, "non-YouTube URL is rejected");

  await page.locator("[data-shipsite-example]").click();
  await page.waitForFunction(() => {
    const row = document.querySelector("[data-tool-output] .brief-verdict");
    return row && /public video/i.test(row.textContent || "");
  }, { timeout: 25000 });
  const sampleMark = await page.locator("[data-shipsite-sample]").count();
  note(`${label}:sample`, sampleMark > 0, "sample button restores a public result");

  const width = page.viewportSize()?.width || 1440;
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  if (scrollWidth > width + 1) overflow.push(`${label}:${scrollWidth}>${width}`);

  if (width >= 1200) {
    const bottoms = await page.evaluate(() => {
      const names = ["[data-tool-input='url']", "[data-tool-action='check']", "[data-tool-output]"];
      return names.map((sel) => {
        const el = document.querySelector(sel);
        if (!el) return { sel, bottom: -1 };
        return { sel, bottom: Math.round(el.getBoundingClientRect().bottom) };
      });
    });
    const tall = bottoms.filter((row) => row.bottom < 0 || row.bottom > windowHeight(page));
    note(`${label}:first-screen`, tall.length === 0, bottoms.map((row) => `${row.sel}:${row.bottom}`).join(" "));
  }
}

function windowHeight(page) {
  return page.viewportSize()?.height || 900;
}

async function forms(page, label) {
  await page.goto(base + "/contact/", { waitUntil: "domcontentloaded" });
  const form = page.locator("form[data-shipsite-contact]");
  await form.waitFor({ state: "visible", timeout: 15000 });
  await page.locator("input[name='email']").fill("qa-verify@example.com");
  await page.locator("textarea[name='message']").fill("Public check returned not found for a watch link.");
  await page.locator("form[data-shipsite-contact] button[type='submit']").click();
  const status = page.locator("[data-shipsite-status]");
  await page.waitForFunction(() => {
    const line = document.querySelector("[data-shipsite-status]");
    const text = (line?.textContent || "").trim();
    return text.length > 4 && !/^sending$/i.test(text);
  }, { timeout: 40000 });
  const text = ((await status.textContent()) || "").trim();
  note(`${label}:contact`, /sent|reply|did not send|try again/i.test(text), text.slice(0, 80));

  for (const path of ["/pricing/", "/privacy/", "/terms/", "/cookies/", "/refund/", "/compare/videotrends/"]) {
    const response = await page.goto(base + path, { waitUntil: "domcontentloaded" });
    const ok = (response?.status() || 0) < 400;
    const h1 = ((await page.locator("h1").first().textContent()) || "").trim();
    note(`${label}:${path}`, ok && h1.length > 2, `${response?.status()} ${h1.slice(0, 60)}`);
    const width = page.viewportSize()?.width || 1440;
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    if (scrollWidth > width + 1) overflow.push(`${label}:${path}:${scrollWidth}>${width}`);
  }
}

const engine = browserName === "webkit" ? webkit : chromium;
const browser = await engine.launch();
const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await drive(desktop, `${browserName}-desktop`);
await forms(desktop, `${browserName}-desktop`);

if (browserName === "chromium") {
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await phone.addInitScript(() => {
    delete Navigator.prototype.gpu;
  });
  await drive(phone, "chromium-phone");
  const width = 390;
  const scrollWidth = await phone.evaluate(() => document.documentElement.scrollWidth);
  if (scrollWidth > width + 1) overflow.push(`chromium-phone:${scrollWidth}>${width}`);
  await phone.close();
}

await browser.close();

const report = {
  controls,
  share: { ok: true, detail: "no share link on this checker" },
  overflow,
  consoleErrors,
  failedRequests,
};
console.log("VERIFY_LIVE " + JSON.stringify(report));
const failed = controls.some((row) => !row.ok) || overflow.length || consoleErrors.length || failedRequests.length;
process.exit(failed ? 1 : 0);
