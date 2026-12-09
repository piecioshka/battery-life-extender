const { test, expect } = require("@playwright/test");
const { version } = require("../package.json");
const { launch, stubSystem, systemCalls } = require("./helpers");

let app;
let page;
let dataDir;

test.beforeEach(async () => {
  ({ app, page, dataDir } = await launch());
  await stubSystem(app);
});

test.afterEach(async () => {
  await app.close();
});

test("starts headless: a hidden window and no tray icon", async () => {
  const state = await app.evaluate(({ BrowserWindow }) => ({
    windows: BrowserWindow.getAllWindows().length,
    visible: BrowserWindow.getAllWindows().some((window) => window.isVisible()),
  }));

  expect(state).toEqual({ windows: 1, visible: false });
  await expect(page).toHaveTitle("Battery Life Extender Settings");
});

test("uses the isolated data folder", async () => {
  const userData = await app.evaluate(({ app: electronApp }) =>
    electronApp.getPath("userData"),
  );

  expect(userData).toBe(dataDir);
});

test("shows the version in a 40 px top bar", async () => {
  const topbar = page.locator(".topbar");

  const label = topbar.locator("#app-version");

  await expect(label).toHaveText(`v${version}`);
  await expect(label).toHaveText(/^v\d+\.\d+\.\d+/);
  // The version sits right after the app name.
  await expect(topbar.locator(".logo + .topbar-version")).toHaveCount(1);
  await expect(topbar.getByRole("heading", { level: 1 })).toHaveText(
    "Battery Life Extender",
  );
  expect((await topbar.boundingBox()).height).toBe(40);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
});

test("centers everything in the top bar vertically", async () => {
  const offsets = await page.evaluate(() => {
    const bar = document.querySelector(".topbar").getBoundingClientRect();
    const middle = bar.top + bar.height / 2;
    return [...document.querySelectorAll(".topbar *")]
      .map((element) => ({ element, box: element.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0 && box.height > 0)
      .map(({ element, box }) => ({
        name: element.id || element.className || element.tagName,
        offset: Math.abs(box.top + box.height / 2 - middle),
      }));
  });

  expect(offsets.map(({ name }) => name)).toEqual([
    "logo",
    "logo-icon",
    "app-version",
  ]);
  for (const { name, offset } of offsets) {
    expect(
      offset,
      `${name} is off the middle of the top bar`,
    ).toBeLessThanOrEqual(1);
  }
});

test("ends the settings with Data, Uninstall and About", async () => {
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Settings");
  await expect(page.getByRole("heading", { level: 3 })).toHaveText([
    "General",
    "Data",
    "Uninstall",
    "About",
  ]);
  await expect(page.locator("#about-version")).toHaveText(`v${version}`);
  await expect(page.locator("#about-version")).toHaveText(/^v\d+\.\d+\.\d+/);
  await expect(page.locator("#about-build")).toHaveText(
    /^[0-9a-f]{7,} \(\d{4}-\d{2}-\d{2} \d{2}:\d{2}\)$/,
  );
});

test("lists only the isolated data folder and reveals it", async () => {
  const rows = page.locator(".location");

  await expect(rows).toHaveCount(1);
  await rows.getByRole("button", { name: "Show in Finder" }).click();

  await expect
    .poll(() => systemCalls(app))
    .toEqual([{ name: "showItemInFolder", args: [dataDir] }]);
});

test("refuses to reveal a path outside its own list", async () => {
  for (const target of ["/", "/etc/hosts", `${dataDir}/..`, "", null]) {
    const outcome = await page.evaluate(
      (path) =>
        window.api.revealLocation(path).then(
          () => "revealed",
          (error) => error.message,
        ),
      target,
    );

    expect(outcome).toContain("unknown location");
  }
  expect(await systemCalls(app)).toEqual([]);
});

test("refuses to uninstall a development run", async () => {
  await expect(page.getByRole("button", { name: "Uninstall…" })).toBeDisabled();
  await expect(page.locator("#uninstall-hint")).toBeVisible();

  const outcome = await page.evaluate(() =>
    window.api.uninstall().then(
      () => "uninstalled",
      (error) => error.message,
    ),
  );

  expect(outcome).toContain("Only the packaged app can uninstall itself");
  expect(await systemCalls(app)).toEqual([]);
});

test("Open at login is off in a development run and never touches the login items", async () => {
  const checkbox = page.getByRole("checkbox", { name: "Open at login" });

  await expect(checkbox).toBeDisabled();
  await expect(checkbox).not.toBeChecked();
  await expect(page.locator("#open-at-login-hint")).toBeVisible();

  const state = await page.evaluate(() => window.api.setOpenAtLogin(true));

  expect(state).toBe(false);
  expect(await systemCalls(app)).toEqual([]);
});

test("does not move between controls with Tab", async () => {
  await page.locator(".location .button").focus();
  await page.keyboard.press("Tab");

  const focused = await page.evaluate(() => document.activeElement.className);

  expect(focused).toBe("button");
});
