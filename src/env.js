const path = require("node:path");

const dataDir = process.env.BATTERY_LIFE_EXTENDER_DATA_DIR;

module.exports = {
  // Electron has no headless flag. The end-to-end tests set this variable, so
  // nothing shows up on the screen: no window, no tray icon, no notifications.
  HEADLESS: process.env.BATTERY_LIFE_EXTENDER_HEADLESS === "1",

  // A data folder moved elsewhere (tests, screenshots). With it the app never
  // touches the system locations of the real install.
  DATA_DIR: dataDir ? path.resolve(dataDir) : null,
};
