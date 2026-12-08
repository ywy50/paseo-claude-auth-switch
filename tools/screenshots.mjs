import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";

await mkdir("dist/preview", { recursive: true });
await mkdir("assets", { recursive: true });
await build({
  entryPoints: ["tools/preview/main.tsx"],
  outfile: "dist/preview/main.js",
  bundle: true,
  platform: "browser",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"', __DEV__: "false" },
  alias: {
    "react-native": "react-native-web",
    "@getpaseo/plugin/client/ui": resolve("tools/preview/ui.tsx"),
    "@getpaseo/plugin/client": resolve("tools/preview/settings.ts"),
    "@getpaseo/plugin": resolve("tools/preview/sdk.ts"),
  },
});
const files = new Map([
  [
    "/",
    [
      "text/html",
      Buffer.from(
        '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/style.css"><div id="root"></div><script src="/main.js"></script>',
      ),
    ],
  ],
  ["/main.js", ["text/javascript", await readFile("dist/preview/main.js")]],
  ["/style.css", ["text/css", await readFile("tools/preview/style.css")]],
  [
    "/icon",
    [
      "text/html",
      Buffer.from(
        "<style>html,body{margin:0;width:256px;height:256px}</style>" +
          (await readFile("tools/preview/icon.svg", "utf8")),
      ),
    ],
  ],
]);
const server = createServer((req, res) => {
  const f = files.get(new URL(req.url, "http://localhost").pathname);
  if (!f) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { "Content-Type": f[0] });
  res.end(f[1]);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1040, height: 1150 },
    deviceScaleFactor: 1,
  });
  page.on("pageerror", (error) => {
    throw error;
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  await page.goto(base);
  await page.evaluate(() => {
    function simulatedMenu(x, y) {
      const overlay = document.createElement("div");
      const holder = document.createElement("div");
      const surface = document.createElement("div");
      const icon = document.createElement("span");
      surface.dataset.menuSurface = "true";
      Object.assign(surface.style, { position: "fixed", left: x + "px", top: y + "px", width: "280px", height: "96px" });
      surface.append(icon);
      holder.append(surface);
      overlay.append(holder);
      document.body.append(overlay);
      return { overlay, icon };
    }
    const stray = simulatedMenu(12, 12);
    const source = simulatedMenu(600, 750);
    const detachStray = window.suppressUnanchoredCopy("demo", stray.icon);
    if (stray.overlay.inert) throw new Error("A single menu must stay visible.");
    const detachSource = window.suppressUnanchoredCopy("demo", source.icon);
    if (!stray.overlay.inert || source.overlay.inert) throw new Error("Only the duplicate overlay should be hidden.");
    detachSource();
    if (stray.overlay.inert) throw new Error("Overlay state must be restored on cleanup.");
    detachStray();
    stray.overlay.remove();
    source.overlay.remove();
  });

  await page
    .getByRole("button", { name: "Claude authentication", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "Use API key: Work" }).click();
  await page
    .getByRole("button", { name: "Claude authentication", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "Use regular login" }).waitFor();
  await page.locator(".frame").screenshot({ path: "assets/picker.png" });
  await page.getByRole("menuitem", { name: "Use regular login" }).click();
  await page
    .getByRole("button", { name: "Claude authentication", exact: true })
    .filter({ hasText: "Claude: regular login" })
    .waitFor();
  await page.goto(base + "/?view=settings");
  await page.getByRole("textbox", { name: "Key file 1 path" }).waitFor();
  await page.locator(".frame").screenshot({ path: "assets/settings.png" });
  await page.getByRole("button", { name: "Add key file", exact: true }).click();
  await page.getByRole("textbox", { name: "Key file 3 name" }).fill("Personal");
  await page
    .getByRole("textbox", { name: "Key file 3 path" })
    .fill("~/keys/secondary");
  if (
    await page
      .getByRole("button", { name: "Save key files", exact: true })
      .isEnabled()
  )
    throw new Error("Duplicate names must block saving.");
  await page
    .getByRole("textbox", { name: "Key file 3 name" })
    .fill("Secondary");
  await page
    .getByRole("button", { name: "Save key files", exact: true })
    .click();
  await page
    .getByText(
      "Saved. Key choices will refresh in each session. Running sessions keep their credentials until reopened.",
      { exact: true },
    )
    .waitFor();
  await page
    .getByRole("button", { name: "Remove key file 2", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Save key files", exact: true })
    .click();
  await page
    .getByText(
      "Saved. Key choices will refresh in each session. Running sessions keep their credentials until reopened.",
      { exact: true },
    )
    .waitFor();
  if (
    (await page
      .getByRole("textbox", { name: "Key file 2 name" })
      .inputValue()) !== "Secondary"
  )
    throw new Error("Removing a row must preserve the remaining key names.");
  await page.getByRole("button", { name: "Claude API", exact: true }).click();
  await page.getByText("≤ $161.50", { exact: true }).waitFor();
  await page.locator(".frame").screenshot({ path: "assets/spending.png" });
  await page
    .getByRole("button", { name: "Start new cycle for Personal", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm new cycle", exact: true })
    .click();
  await page.getByText("$0.00", { exact: true }).waitFor();
  await page.getByText("$72.00", { exact: true }).waitFor();
  await page
    .getByRole("textbox", { name: "Key file 1 allowance USD" })
    .waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + "/?view=usage&compact=1");
  await page.getByText("≤ $161.50", { exact: true }).waitFor();
  if (
    await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
  )
    throw new Error("Compact spending screen overflows horizontally.");
  await page
    .locator(".frame")
    .screenshot({ path: "dist/preview/spending-compact.png" });
  await page.goto(base + "/icon");
  await page.setViewportSize({ width: 256, height: 256 });
  await page.screenshot({ path: "assets/icon.png", omitBackground: true });
  console.log(
    "Captured picker and settings UI previews with demo host data; settings save and both menu paths render.",
  );
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
