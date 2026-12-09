require("debug").enable("*");

const console = {
  log: require("debug")("battery-life-extender:index:log"),
  warn: require("debug")("battery-life-extender:index:warn"),
  debug: require("debug")("battery-life-extender:index:debug"),
  error: require("debug")("battery-life-extender:index:error"),
};

const { app } = require("electron");
const { HEADLESS, DATA_DIR } = require("./src/env");
const { appName, INTERVAL_TIME } = require("./src/config");

// Before anything asks for a path: the data folder follows the app name.
app.setName(appName);
if (DATA_DIR) {
  app.setPath("userData", DATA_DIR);
}

const { verify } = require("./src/logic");
const { initLoginItem } = require("./src/login-item");
const { setup: setupTray } = require("./src/tray");
const { registerIpc, openSettings } = require("./src/settings");

function watchBattery() {
  setInterval(async () => {
    try {
      await verify();
    } catch (err) {
      console.error(err);
    }
  }, INTERVAL_TIME);
}

/**
 * Go go go!!1
 */
async function main() {
  // The app works in the background
  app.hide?.();
  app.dock?.hide();

  registerIpc();

  if (HEADLESS) {
    // No tray icon to open the settings from, so the hidden window starts
    // right away. The battery is left alone: no checks and no notifications.
    openSettings();
    return;
  }

  setupTray();

  // The installed app opens at login unless the user turned it off.
  initLoginItem();

  if (app.isInApplicationsFolder?.()) {
    console.log("App is in /Applications/ folder");
  } else {
    console.warn("App is NOT in /Applications/ folder");
  }

  watchBattery();
}

// A menu bar app keeps running after its settings window is closed.
app.on("window-all-closed", () => {});

app.on("ready", main);
