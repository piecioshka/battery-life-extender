const { mkdirSync, mkdtempSync } = require("node:fs");
const path = require("node:path");
const { _electron: electron } = require("@playwright/test");

const ROOT = path.join(__dirname, "..");
const TMP_ROOT = path.join(ROOT, "tmp", "e2e");

/** The environment for the app: headless, without the editor's Electron flag. */
function cleanEnv() {
  const env = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined && key !== "ELECTRON_RUN_AS_NODE") {
      env[key] = value;
    }
  }
  return { ...env, BATTERY_LIFE_EXTENDER_HEADLESS: "1" };
}

/**
 * Launches the app from source with an isolated data folder in `tmp/`. The
 * headless mode keeps the window hidden, creates no tray icon and never reads
 * the battery or shows a notification.
 */
async function launch() {
  mkdirSync(TMP_ROOT, { recursive: true });
  const dir = mkdtempSync(path.join(TMP_ROOT, "run-"));
  const dataDir = path.join(dir, "user-data");
  const app = await electron.launch({
    args: [ROOT],
    cwd: ROOT,
    env: { ...cleanEnv(), BATTERY_LIFE_EXTENDER_DATA_DIR: dataDir },
  });
  const page = await app.firstWindow();
  await page.locator("body[data-ready]").waitFor();
  return { app, page, dataDir };
}

/**
 * Replaces everything that would reach outside the app (Finder, the Trash,
 * native dialogs, login items) with recorders, so a test can never open a
 * system window or change the system. Fails when a stub did not stick.
 */
async function stubSystem(app) {
  const stuck = await app.evaluate(({ app: electronApp, dialog, shell }) => {
    const calls = [];
    globalThis.systemCalls = calls;
    const record = (name, result) => {
      const stub = (...args) => {
        calls.push({
          name,
          args: args.filter((arg) => typeof arg === "string"),
        });
        return result;
      };
      return stub;
    };
    const stubs = [
      [shell, "showItemInFolder", record("showItemInFolder", undefined)],
      [shell, "trashItem", record("trashItem", Promise.resolve())],
      [
        dialog,
        "showMessageBox",
        record("showMessageBox", Promise.resolve({ response: 1 })),
      ],
      [
        electronApp,
        "setLoginItemSettings",
        record("setLoginItemSettings", undefined),
      ],
    ];
    return stubs.every(([target, name, stub]) => {
      target[name] = stub;
      return target[name] === stub;
    });
  });
  if (!stuck) {
    throw new Error("Could not stub the system calls");
  }
}

/** The system calls recorded since `stubSystem`. */
function systemCalls(app) {
  return app.evaluate(() => globalThis.systemCalls);
}

module.exports = { launch, stubSystem, systemCalls };
