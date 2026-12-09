const { spawn } = require("node:child_process");
const { existsSync } = require("node:fs");
const { mkdir, mkdtemp, rename, rm } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { app, BrowserWindow, dialog, ipcMain, shell } = require("electron");

const {
  APP_NAME,
  appLocations,
  bundlePath,
  formatBuild,
  readBuildInfo,
  trashFolderName,
  trashLayout,
  uninstallTargets,
} = require("./app-info");
const { HEADLESS, DATA_DIR } = require("./env");
const { isAvailable, isOpenAtLogin, setOpenAtLogin } = require("./login-item");

const TOPBAR_HEIGHT = 40;
const TRAFFIC_LIGHTS_HEIGHT = 14;

const build = formatBuild(readBuildInfo(__dirname));

let window = null;

/** The bundle of the installed app; a development run uses Electron's own. */
function installedBundle() {
  return app.isPackaged ? bundlePath(app.getPath("exe")) : null;
}

function appInfo() {
  return {
    version: app.getVersion(),
    build,
    canUninstall: installedBundle() !== null,
    canOpenAtLogin: isAvailable(),
  };
}

/** Folders and files of the app that exist on this Mac, for the settings. */
function locations() {
  return appLocations({
    home: os.homedir(),
    bundle: installedBundle(),
    dataDir: app.getPath("userData"),
    isolated: DATA_DIR !== null,
    exists: existsSync,
  });
}

/** Shows one of the app's locations in Finder; any other path is refused. */
function revealLocation(target) {
  if (!locations().some((location) => location.path === target)) {
    throw new TypeError("unknown location");
  }
  shell.showItemInFolder(target);
  return true;
}

/**
 * Gathers the targets in one dated folder and moves that folder to the Trash,
 * so the Trash shows a single item. A target on another volume cannot be
 * renamed into the folder and goes to the Trash on its own.
 */
async function trashTogether(targets) {
  const staging = await mkdtemp(
    path.join(app.getPath("temp"), "battery-life-extender-uninstall-"),
  );
  const folder = path.join(staging, trashFolderName(new Date()));
  for (const { source, destination } of trashLayout(
    targets,
    os.homedir(),
    folder,
  )) {
    try {
      await mkdir(path.dirname(destination), { recursive: true });
      await rename(source, destination);
    } catch {
      await shell.trashItem(source);
    }
  }
  if (existsSync(folder)) {
    await shell.trashItem(folder);
  }
  await rm(staging, { recursive: true, force: true });
}

/**
 * Moves the app and everything it left on disk to the Trash, then quits.
 * Chromium writes into the data folder once more while quitting, so a
 * detached shell removes what reappears there after the app exits.
 */
async function uninstall() {
  const bundle = installedBundle();
  if (!bundle) {
    throw new Error("Only the packaged app can uninstall itself");
  }
  const { response } = await dialog.showMessageBox(window, {
    type: "warning",
    message: `Uninstall ${APP_NAME}?`,
    detail:
      "The app, its settings and caches go to the Trash, in one dated folder. The app quits right after.",
    buttons: ["Uninstall", "Cancel"],
    defaultId: 1,
    cancelId: 1,
  });
  if (response !== 0) {
    return false;
  }
  const isolated = DATA_DIR !== null;
  if (!isolated) {
    // The login item belongs to the real install and would outlive the app.
    setOpenAtLogin(false);
  }
  const dataDir = app.getPath("userData");
  const targets = uninstallTargets({
    home: os.homedir(),
    bundle,
    dataDir,
    isolated,
  });
  await trashTogether(targets.filter((target) => existsSync(target)));
  const cleanup = spawn(
    "/bin/sh",
    [
      "-c",
      'while kill -0 "$1" 2>/dev/null; do sleep 0.2; done; rm -rf "$2"',
      "sh",
      String(process.pid),
      dataDir,
    ],
    { detached: true, stdio: "ignore" },
  );
  cleanup.unref();
  app.quit();
  return true;
}

function registerIpc() {
  const operations = {
    appInfo,
    locations,
    revealLocation,
    uninstall,
    openAtLogin: isOpenAtLogin,
    setOpenAtLogin,
  };
  for (const [name, operation] of Object.entries(operations)) {
    ipcMain.handle(`settings:${name}`, (_event, arg) => operation(arg));
  }
}

function createWindow() {
  window = new BrowserWindow({
    width: 560,
    height: 520,
    minWidth: 400,
    minHeight: 400,
    show: false,
    title: `${APP_NAME} Settings`,
    titleBarStyle: "hidden",
    // Centered vertically in the top bar.
    trafficLightPosition: {
      x: 14,
      y: (TOPBAR_HEIGHT - TRAFFIC_LIGHTS_HEIGHT) / 2,
    },
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      backgroundThrottling: !HEADLESS,
    },
  });
  window.loadFile(path.join(__dirname, "renderer", "settings.html"));
  window.on("closed", () => {
    window = null;
  });
  return window;
}

/** Opens the settings window, or brings the open one to the front. */
function openSettings() {
  if (!window) {
    createWindow();
  }
  if (HEADLESS) {
    return;
  }
  if (window.isMinimized()) {
    window.restore();
  }
  window.show();
  app.focus({ steal: true });
}

module.exports = { registerIpc, openSettings };
