# Link-preview image

`og-image.html` is the source of `client/public/og-image.png`, the 1200 × 630
image that WhatsApp, Slack, X and other apps show when someone shares a Glossia
link (`og:image` in `client/index.html`).

To change it, edit the HTML and render it again with the Playwright that the
e2e tests already install (run from the repo root; it needs internet for the
Google Fonts):

```sh
cd e2e && node -e '
const { chromium } = require("@playwright/test");
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto("file://" + require("path").resolve("../docs/og-image/og-image.html"));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "../client/public/og-image.png" });
  await browser.close();
})();'
```

If the picture changes, update `og:image:alt` in `client/index.html` too.
Apps cache previews: a link already shared may keep the old image for a while.
